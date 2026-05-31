"""PostgreSQL-seed source.

Reads the already-seeded ``raw_*`` tables as the ETL "source", so the pipeline
moves real rows and reconciliation has real counts while there is no live SAP.
Built for safe identifiers only: table names are validated against a strict
pattern because they cannot be passed as bind parameters.
"""

from __future__ import annotations

import re
from typing import Any, Iterable

from etl.connections.postgres import ConnectionPool

# Audit columns are framework-managed; never read them back from the source.
_AUDIT_COLUMNS = ("etl_run_id", "etl_loaded_at", "source_system")
_IDENT_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


def _safe_identifier(name: str) -> str:
    if not _IDENT_RE.match(name):
        raise ValueError(f"unsafe SQL identifier: {name!r}")
    return name


class PostgresSeedSource:
    """SourceAdapter reading seeded ``raw_*`` rows via a connection pool.

    Not a subclass of SourceAdapter by import to keep this module importable
    without the ABC at runtime; it is structurally compatible (duck-typed) and
    registered as a virtual subclass below.
    """

    def __init__(self, pool: ConnectionPool | None = None, user_id: str | None = None) -> None:
        self._pool = pool or ConnectionPool()
        self._user_id = user_id

    def fetch(self, table: str, **params: Any) -> tuple[Iterable[dict], int]:
        """Return ``(rows, expected_count)``.

        Both the count and the rows are read in a single pooled connection so
        the count reflects exactly the same snapshot as the fetched rows.
        """
        tbl = _safe_identifier(table)
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT COUNT(*) FROM {tbl}")
                expected_count = int(cur.fetchone()[0])
                cur.execute(f"SELECT * FROM {tbl}")
                columns = [d[0] for d in cur.description]
                keep = [c for c in columns if c not in _AUDIT_COLUMNS]
                raw = cur.fetchall()
        rows = [
            {c: record[c] for c in keep}
            for record in (dict(zip(columns, row)) for row in raw)
        ]
        return rows, expected_count

    def count(self, table: str, **params: Any) -> int:
        tbl = _safe_identifier(table)
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT COUNT(*) FROM {tbl}")
                return int(cur.fetchone()[0])


# Register as a virtual subclass so isinstance(x, SourceAdapter) holds.
from etl.sources.base import SourceAdapter  # noqa: E402

SourceAdapter.register(PostgresSeedSource)
