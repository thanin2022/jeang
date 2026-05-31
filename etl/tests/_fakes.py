"""Shared fake DB pool/cursor for SQL-shape tests (no real database)."""

from __future__ import annotations

from contextlib import contextmanager


class FakeCursor:
    def __init__(self, sink, fetchone_values=None):
        self._sink = sink
        self._fetchone_values = list(fetchone_values or [])

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    def execute(self, sql, params=None):
        self._sink.append((sql, params))

    def fetchone(self):
        if self._fetchone_values:
            return self._fetchone_values.pop(0)
        return (0,)

    def fetchall(self):
        return []

    @property
    def description(self):
        return [("bukrs",), ("butxt",), ("etl_run_id",), ("etl_loaded_at",), ("source_system",)]


class FakeConn:
    def __init__(self, sink, fetchone_values=None):
        self._sink = sink
        self._fetchone_values = fetchone_values

    def cursor(self):
        return FakeCursor(self._sink, self._fetchone_values)


class FakePool:
    """Captures executed (sql, params) tuples; records audit user_id calls."""

    def __init__(self, fetchone_values=None):
        self.executed: list = []
        self.user_ids: list = []
        self._fetchone_values = fetchone_values

    @contextmanager
    def connection(self, user_id=None):
        self.user_ids.append(user_id)
        yield FakeConn(self.executed, self._fetchone_values)
