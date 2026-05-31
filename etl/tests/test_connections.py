"""ConnectionPool tests with a faked psycopg2 module (no real DB).

Covers audit attribution (SET LOCAL app.user_id), commit on success, and
rollback on exception, plus the vault secret resolver.
"""

from __future__ import annotations

import sys
import types

import pytest

from etl.config import EtlSettings
from etl.connections.postgres import ConnectionPool


class _Cursor:
    def __init__(self, sink):
        self._sink = sink

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def execute(self, sql, params=None):
        self._sink.append((sql, params))


class _Conn:
    def __init__(self, sink):
        self._sink = sink
        self.committed = False
        self.rolled_back = False

    def cursor(self):
        return _Cursor(self._sink)

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True


class _Pool:
    def __init__(self, *a, **k):
        self.sink = []
        self.conn = _Conn(self.sink)
        self.returned = []

    def getconn(self):
        return self.conn

    def putconn(self, conn):
        self.returned.append(conn)

    def closeall(self):
        pass


@pytest.fixture
def fake_psycopg2(monkeypatch):
    pools = []

    def _factory(*a, **k):
        p = _Pool()
        pools.append(p)
        return p

    pool_mod = types.SimpleNamespace(SimpleConnectionPool=_factory)
    fake = types.ModuleType("psycopg2")
    fake.pool = pool_mod
    monkeypatch.setitem(sys.modules, "psycopg2", fake)
    monkeypatch.setitem(sys.modules, "psycopg2.pool", pool_mod)
    return pools


def test_connection_sets_attribution_and_commits(fake_psycopg2):
    cp = ConnectionPool(EtlSettings(app_user_id="etl_svc"))
    with cp.connection() as conn:
        pass
    pool = fake_psycopg2[0]
    # First statement is the SET LOCAL attribution via set_config.
    sql, params = pool.sink[0]
    assert "set_config('app.user_id'" in sql
    assert params == ("etl_svc",)
    assert conn.committed is True
    assert pool.returned == [conn]


def test_connection_rolls_back_on_error(fake_psycopg2):
    cp = ConnectionPool(EtlSettings())
    with pytest.raises(RuntimeError):
        with cp.connection(user_id="alice") as conn:
            raise RuntimeError("boom")
    pool = fake_psycopg2[0]
    assert conn.rolled_back is True
    assert conn.committed is False
    assert pool.returned == [conn]  # connection returned even on failure
    assert pool.sink[0][1] == ("alice",)  # explicit user_id wins


def test_vault_get_secret(monkeypatch):
    from etl.connections import vault

    monkeypatch.setenv("ETL_SECRET_PG_PASSWORD", "s3cret")
    assert vault.get_secret("pg_password") == "s3cret"
    assert vault.get_secret("missing", default="d") == "d"
    with pytest.raises(vault.SecretNotFoundError):
        vault.get_secret("nope")
