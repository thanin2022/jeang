"""BaseRfcExtractor — the reusable extract/transform/load/reconcile skeleton.

Subclasses (e.g. a future ``T001Extractor``) declare ``source_table``,
``target_table``, ``primary_key`` and override :meth:`transform` /
:meth:`validate`. The :meth:`run` method drives the lifecycle:

    open audit run -> [extract -> transform -> validate -> load] with retry
    -> reconcile -> close audit run

The extractor depends only on the :class:`SourceAdapter` interface and a
loader, never on ``pyrfc``/``psycopg2`` directly — that single seam keeps it
unit-testable with mocks and lets the real SAP source drop in later.
"""

from __future__ import annotations

import time
from abc import ABC
from dataclasses import dataclass
from typing import Any, Sequence

from etl.config import EtlSettings, get_settings
from etl.loaders.postgres_loader import PostgresLoader
from etl.sources.base import SourceAdapter
from etl.utils.audit import AuditLogger
from etl.utils.logger import get_logger
from etl.utils.reconciliation import Reconciler, ReconResult


class RetryableError(Exception):
    """Transient failure (e.g. RFC timeout) — eligible for backoff retry."""


class ValidationError(Exception):
    """Non-retryable: extracted data failed validation."""


@dataclass
class ExtractResult:
    run_id: str
    status: str
    rows_extracted: int
    rows_loaded: int
    reconciled: bool


class BaseRfcExtractor(ABC):
    """Base class for all raw_* extractors."""

    #: SAP/source table identifier (set by subclass).
    source_table: str = ""
    #: Target raw_* table (set by subclass).
    target_table: str = ""
    #: Primary key columns for idempotent upsert (set by subclass).
    primary_key: Sequence[str] = ()
    #: Run type recorded in the audit log.
    run_type: str = "FULL"

    def __init__(
        self,
        source: SourceAdapter,
        loader: PostgresLoader | None = None,
        audit: AuditLogger | None = None,
        reconciler: Reconciler | None = None,
        settings: EtlSettings | None = None,
    ) -> None:
        if not self.source_table or not self.target_table or not self.primary_key:
            raise ValueError(
                f"{type(self).__name__} must set source_table, target_table, primary_key"
            )
        self.source = source
        self.loader = loader or PostgresLoader()
        self.audit = audit or AuditLogger()
        self.reconciler = reconciler or Reconciler()
        self.settings = settings or get_settings()
        self.log = get_logger("etl.extractor")

    # --- overridable hooks ------------------------------------------------
    def transform(self, row: dict) -> dict:
        """Clean/convert a single source row. Default: identity."""
        return row

    def validate(self, rows: list[dict]) -> None:
        """Validate the transformed batch. Raise ValidationError on failure.

        Default: ensure every row carries all primary-key columns non-null.
        """
        for row in rows:
            for col in self.primary_key:
                if row.get(col) in (None, ""):
                    raise ValidationError(
                        f"{self.target_table}: row missing PK column {col!r}"
                    )

    # --- internals --------------------------------------------------------
    def _extract_and_load(self, run_id: str, **params: Any) -> tuple[int, int, int]:
        raw_rows, expected_count = self.source.fetch(self.source_table, **params)
        rows = [self.transform(r) for r in raw_rows]
        self.validate(rows)
        loaded = self.loader.upsert(
            self.target_table, rows, self.primary_key, run_id
        )
        # Prefer the count the adapter returned alongside the rows (same
        # snapshot, no extra round trip). Fall back to source.count() only when
        # the adapter cannot pre-count.
        if expected_count is None:
            expected_count = self.source.count(self.source_table, **params)
        return len(rows), loaded, expected_count

    def _with_retry(self, fn, *args, **kwargs):
        delays = self.settings.retry_delays()
        last_exc: Exception | None = None
        for attempt, delay in enumerate(delays, start=1):
            try:
                return fn(*args, **kwargs)
            except RetryableError as exc:
                last_exc = exc
                self.log.warning(
                    "retryable failure",
                    extra={"attempt": attempt, "table": self.target_table},
                )
                if attempt < len(delays):
                    time.sleep(delay)
        assert last_exc is not None
        raise last_exc

    # --- entry point ------------------------------------------------------
    def run(self, **params: Any) -> ExtractResult:
        run_id = self.audit.open_run(
            self.source_table, self.target_table, self.run_type
        )
        self.log.info(
            "etl run started",
            extra={"run_id": run_id, "table": self.target_table},
        )
        try:
            extracted, loaded, expected_count = self._with_retry(
                self._extract_and_load, run_id, **params
            )
        except Exception as exc:  # noqa: BLE001 — record any failure to audit
            self.audit.close_run(run_id, "FAILED", error_message=str(exc))
            self.log.error(
                "etl run failed",
                extra={"run_id": run_id, "table": self.target_table},
                exc_info=True,
            )
            raise

        # Reconcile the source's authoritative count against rows loaded.
        recon = self.reconciler.record(
            "L1_RAW_LOAD",
            self.source_table,
            self.target_table,
            ReconResult(source_count=expected_count, target_count=loaded),
        )
        status = "SUCCESS" if recon.matched else "PARTIAL"
        self.audit.close_run(
            run_id,
            status,
            rows_extracted=extracted,
            rows_loaded=loaded,
        )
        self.log.info(
            "etl run finished",
            extra={"run_id": run_id, "table": self.target_table, "status": status},
        )
        return ExtractResult(
            run_id=run_id,
            status=status,
            rows_extracted=extracted,
            rows_loaded=loaded,
            reconciled=recon.matched,
        )
