"""Idempotent PostgreSQL loader.

Upserts rows into a ``raw_*`` table via ``INSERT ... ON CONFLICT (<pk>)
DO UPDATE`` so a re-run produces identical rows (Risk: idempotency mandatory).
Each row is stamped with provenance columns ``etl_run_id``, ``etl_loaded_at``
(DB default CURRENT_TIMESTAMP), and ``source_system``.

Rows are written in batches (default 500, D007) to stay under the PostgreSQL
65,535 bind-parameter limit.

MSSQL note: ``ON CONFLICT`` has no T-SQL equivalent — port to ``MERGE``
(see mssql_porting_notes.md).
"""

from __future__ import annotations

import re
from typing import Iterable, Sequence

from etl.config import get_settings
from etl.connections.postgres import ConnectionPool

_IDENT_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


def _safe_identifier(name: str) -> str:
    if not _IDENT_RE.match(name):
        raise ValueError(f"unsafe SQL identifier: {name!r}")
    return name


def _batched(rows: list, size: int):
    for i in range(0, len(rows), size):
        yield rows[i : i + size]


class PostgresLoader:
    """Idempotent upsert loader for a single ``raw_*`` table."""

    def __init__(self, pool: ConnectionPool | None = None, user_id: str | None = None) -> None:
        self._pool = pool or ConnectionPool()
        self._settings = get_settings()
        self._user_id = user_id

    def upsert(
        self,
        table: str,
        rows: Iterable[dict],
        pk: Sequence[str],
        run_id: str,
    ) -> int:
        """Upsert ``rows`` into ``table`` keyed on ``pk``. Returns rows loaded."""
        tbl = _safe_identifier(table)
        pk_cols = [_safe_identifier(c) for c in pk]
        rows = list(rows)
        if not rows:
            return 0

        # Stable column order from the first row + framework provenance columns.
        data_cols = [_safe_identifier(c) for c in rows[0].keys()]
        insert_cols = data_cols + ["etl_run_id", "source_system"]
        update_cols = [c for c in data_cols if c not in pk_cols]

        col_list = ", ".join(insert_cols)
        placeholders = "(" + ", ".join(["%s"] * len(insert_cols)) + ")"
        conflict = ", ".join(pk_cols)
        set_clause = ", ".join(
            f"{c} = EXCLUDED.{c}" for c in update_cols + ["etl_run_id", "source_system"]
        )
        # etl_loaded_at refreshed on update so re-runs show the latest load time.
        set_clause += ", etl_loaded_at = CURRENT_TIMESTAMP"

        loaded = 0
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                for batch in _batched(rows, self._settings.batch_size):
                    values_sql = ", ".join([placeholders] * len(batch))
                    params: list = []
                    for row in batch:
                        params.extend(row.get(c) for c in data_cols)
                        params.append(run_id)
                        params.append(self._settings.source_system)
                    sql = (
                        f"INSERT INTO {tbl} ({col_list}) VALUES {values_sql} "
                        f"ON CONFLICT ({conflict}) DO UPDATE SET {set_clause}"
                    )
                    cur.execute(sql, params)
                    loaded += len(batch)
        return loaded

    def count(self, table: str) -> int:
        tbl = _safe_identifier(table)
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                cur.execute(f"SELECT COUNT(*) FROM {tbl}")
                return int(cur.fetchone()[0])
