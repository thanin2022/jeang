"""ETL run audit — writes to ``aud_etl_run_log``.

Lifecycle:
    run_id = audit.open_run(source_table, target_table, run_type)
    ... extract / load ...
    audit.close_run(run_id, status="SUCCESS", rows_extracted=.., rows_loaded=..)

``status`` is one of SUCCESS / FAILED / PARTIAL (matches the CHECK domain in
``sql/04_ddl_aud.sql``). run_id is a UUID4 string (VARCHAR(36)).
"""

from __future__ import annotations

import uuid
from typing import Any, Optional

from etl.connections.postgres import ConnectionPool

VALID_STATUS = {"SUCCESS", "FAILED", "PARTIAL"}
VALID_RUN_TYPE = {"FULL", "INCR", "ROLLING"}


class AuditLogger:
    """Writes ETL run rows to ``aud_etl_run_log``."""

    def __init__(self, pool: ConnectionPool | None = None, user_id: str | None = None) -> None:
        self._pool = pool or ConnectionPool()
        self._user_id = user_id

    def open_run(
        self,
        source_table: str,
        target_table: str,
        run_type: str = "FULL",
        from_date: Any = None,
        to_date: Any = None,
    ) -> str:
        if run_type not in VALID_RUN_TYPE:
            raise ValueError(f"invalid run_type: {run_type!r}")
        run_id = str(uuid.uuid4())
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO aud_etl_run_log
                        (run_id, source_table, target_table, run_type,
                         run_started_at, status, from_date, to_date)
                    VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP, 'PARTIAL', %s, %s)
                    """,
                    (run_id, source_table, target_table, run_type, from_date, to_date),
                )
        return run_id

    def close_run(
        self,
        run_id: str,
        status: str,
        rows_extracted: int = 0,
        rows_loaded: int = 0,
        rows_rejected: int = 0,
        error_message: Optional[str] = None,
    ) -> None:
        if status not in VALID_STATUS:
            raise ValueError(f"invalid status: {status!r}")
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE aud_etl_run_log
                       SET run_ended_at = CURRENT_TIMESTAMP,
                           status = %s,
                           rows_extracted = %s,
                           rows_loaded = %s,
                           rows_rejected = %s,
                           error_message = %s
                     WHERE run_id = %s
                    """,
                    (
                        status,
                        rows_extracted,
                        rows_loaded,
                        rows_rejected,
                        error_message,
                        run_id,
                    ),
                )
