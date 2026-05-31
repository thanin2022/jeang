"""Pipeline runner — execute extractors sequentially.

Extractors run in declared order (master data first; e.g. T001 before
BSEG/BKPF). Each extractor already retries internally with exponential
backoff; the pipeline decides whether a failure is *critical* (stop) or
*continue-on-warning*.

A PARTIAL result (reconciliation mismatch) is a warning by default; a raised
exception (load failure after retries) is critical.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from etl.extractors.base import BaseRfcExtractor, ExtractResult
from etl.utils.logger import get_logger


@dataclass
class PipelineReport:
    results: list[ExtractResult] = field(default_factory=list)
    failures: list[tuple[str, str]] = field(default_factory=list)  # (table, error)

    @property
    def ok(self) -> bool:
        return not self.failures


class Pipeline:
    """Runs a list of extractors in order."""

    def __init__(self, extractors: list[BaseRfcExtractor], stop_on_critical: bool = True) -> None:
        self.extractors = extractors
        self.stop_on_critical = stop_on_critical
        self.log = get_logger("etl.pipeline")

    def run(self, **params: Any) -> PipelineReport:
        report = PipelineReport()
        for extractor in self.extractors:
            name = extractor.target_table
            try:
                result = extractor.run(**params)
                report.results.append(result)
                if not result.reconciled:
                    self.log.warning(
                        "reconciliation mismatch (warning)",
                        extra={"table": name, "run_id": result.run_id},
                    )
            except Exception as exc:  # noqa: BLE001
                report.failures.append((name, str(exc)))
                self.log.error(
                    "extractor failed (critical)",
                    extra={"table": name},
                    exc_info=True,
                )
                if self.stop_on_critical:
                    break
        return report
