"""Loader SQL-shape tests.

These don't touch a database; they capture the SQL/params the loader would
execute via a fake connection/cursor, asserting idempotent UPSERT shape,
provenance stamping, and batching.
"""

from __future__ import annotations

from contextlib import contextmanager

from etl.config import EtlSettings
from etl.loaders.postgres_loader import PostgresLoader


class _FakeCursor:
    def __init__(self, sink):
        self._sink = sink

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def execute(self, sql, params=None):
        self._sink.append((sql, params))

    def fetchone(self):
        return (0,)


class _FakeConn:
    def __init__(self, sink):
        self._sink = sink

    def cursor(self):
        return _FakeCursor(self._sink)


class _FakePool:
    def __init__(self):
        self.executed: list = []

    @contextmanager
    def connection(self, user_id=None):
        yield _FakeConn(self.executed)


def _loader(batch_size=500):
    pool = _FakePool()
    loader = PostgresLoader(pool=pool)
    loader._settings = EtlSettings(batch_size=batch_size, source_system="SAP_ECC_PRD")
    return loader, pool


def test_upsert_builds_on_conflict_with_provenance():
    loader, pool = _loader()
    rows = [{"bukrs": "1000", "butxt": "A"}]
    loaded = loader.upsert("raw_t001", rows, pk=("bukrs",), run_id="r1")

    assert loaded == 1
    sql, params = pool.executed[0]
    assert "INSERT INTO raw_t001" in sql
    assert "ON CONFLICT (bukrs) DO UPDATE SET" in sql
    assert "etl_loaded_at = CURRENT_TIMESTAMP" in sql
    # PK column not in the SET assignment list (only updates non-pk + provenance).
    assert "bukrs = EXCLUDED.bukrs" not in sql
    assert "butxt = EXCLUDED.butxt" in sql
    # Provenance appended to params: run_id + source_system.
    assert "r1" in params
    assert "SAP_ECC_PRD" in params


def test_upsert_empty_is_noop():
    loader, pool = _loader()
    assert loader.upsert("raw_t001", [], pk=("bukrs",), run_id="r1") == 0
    assert pool.executed == []


def test_upsert_batches_rows():
    loader, pool = _loader(batch_size=2)
    rows = [{"bukrs": str(i)} for i in range(5)]
    loaded = loader.upsert("raw_t001", rows, pk=("bukrs",), run_id="r1")
    assert loaded == 5
    # 5 rows / batch 2 -> 3 INSERT statements.
    assert len(pool.executed) == 3


def test_upsert_rejects_unsafe_table():
    loader, _ = _loader()
    try:
        loader.upsert("raw_t001; DROP TABLE x", [{"bukrs": "1"}], ("bukrs",), "r1")
        assert False, "expected ValueError"
    except ValueError:
        pass
