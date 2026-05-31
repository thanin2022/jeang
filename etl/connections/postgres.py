"""PostgreSQL connection pool with audit attribution.

``psycopg2`` is imported lazily so the framework (and its mocked unit tests)
can run on interpreters / environments where the binary wheel is unavailable.

Audit attribution: every transaction issues
``SET LOCAL "app.user_id" = %s`` so triggers / row stamps can read the acting
identity via ``current_setting('app.user_id', true)``. This is the PostgreSQL
stand-in for MSSQL ``SESSION_CONTEXT`` (see mssql_porting_notes.md).
"""

from __future__ import annotations

from contextlib import contextmanager
from typing import Iterator

from etl.config import EtlSettings, get_settings


class ConnectionPool:
    """Thin wrapper over ``psycopg2.pool.SimpleConnectionPool``.

    Construction does not import psycopg2; the import happens on first
    :meth:`_ensure_pool`, keeping module import side-effect free for tests.
    """

    def __init__(self, settings: EtlSettings | None = None) -> None:
        self._settings = settings or get_settings()
        self._pool = None

    def _ensure_pool(self):
        if self._pool is None:
            from psycopg2 import pool as _pool  # lazy

            self._pool = _pool.SimpleConnectionPool(
                self._settings.pool_min,
                self._settings.pool_max,
                dsn=self._settings.dsn,
            )
        return self._pool

    @contextmanager
    def connection(self, user_id: str | None = None) -> Iterator["object"]:
        """Yield a pooled connection inside a transaction.

        Sets the ``app.user_id`` GUC for audit attribution, commits on clean
        exit, rolls back on exception, and always returns the connection to
        the pool.
        """
        pool = self._ensure_pool()
        conn = pool.getconn()
        attribution = user_id or self._settings.app_user_id
        try:
            with conn.cursor() as cur:
                # set_config(..., is_local=true) == SET LOCAL, scoped to txn.
                cur.execute(
                    "SELECT set_config('app.user_id', %s, true)", (attribution,)
                )
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            pool.putconn(conn)

    def closeall(self) -> None:
        if self._pool is not None:
            self._pool.closeall()
            self._pool = None
