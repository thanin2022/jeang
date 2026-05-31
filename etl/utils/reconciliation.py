"""Reconciliation — compare source vs. target counts (and optional sums).

Writes the outcome to ``aud_reconciliation_result`` and returns a
:class:`ReconResult` so the caller can decide run status (mismatch -> PARTIAL).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from etl.connections.postgres import ConnectionPool


@dataclass
class ReconResult:
    source_count: int
    target_count: int
    source_sum: Optional[float] = None
    target_sum: Optional[float] = None

    @property
    def matched(self) -> bool:
        if self.source_count != self.target_count:
            return False
        if self.source_sum is not None and self.target_sum is not None:
            return round(self.source_sum, 2) == round(self.target_sum, 2)
        return True


class Reconciler:
    """Records reconciliation results to ``aud_reconciliation_result``."""

    def __init__(self, pool: ConnectionPool | None = None, user_id: str | None = None) -> None:
        self._pool = pool or ConnectionPool()
        self._user_id = user_id

    def record(
        self,
        recon_layer: str,
        source_table: str,
        target_table: str,
        result: ReconResult,
        recon_date: object = None,
    ) -> ReconResult:
        with self._pool.connection(self._user_id) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO aud_reconciliation_result
                        (recon_layer, recon_date, source_table, target_table,
                         source_count, target_count, source_sum, target_sum)
                    VALUES (%s, COALESCE(%s, CURRENT_DATE), %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        recon_layer,
                        recon_date,
                        source_table,
                        target_table,
                        result.source_count,
                        result.target_count,
                        result.source_sum,
                        result.target_sum,
                    ),
                )
        return result
