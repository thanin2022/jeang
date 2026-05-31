"""Test fixtures: in-memory fakes for source / loader / audit / reconciler.

These let the framework's control flow (retry, lifecycle, reconciliation) be
tested without psycopg2 or a live database. An optional real-PostgreSQL
fixture is provided but skipped unless ``ETL_PG_TEST_DSN`` is set.
"""

from __future__ import annotations

import os
import sys

# Ensure the repo root (parent of the etl/ package) is importable regardless of
# pytest's rootdir/invocation directory.
_REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

import pytest

from etl.extractors.base import RetryableError
from etl.utils.reconciliation import ReconResult


class FakeSource:
    """SourceAdapter-compatible fake.

    ``rows`` is the data returned by fetch(); ``fail_times`` makes the first N
    fetch() calls raise RetryableError to exercise backoff.

    ``expected_count`` controls the second element of fetch()'s tuple:
      - omitted  -> defaults to len(rows) (the happy, matching case)
      - a number -> simulates a source/target reconciliation mismatch
      - None     -> adapter cannot pre-count; caller falls back to count()
    ``count_override`` sets what the fallback count() returns.
    """

    _UNSET = object()

    def __init__(self, rows, fail_times: int = 0, count_override=None,
                 expected_count=_UNSET):
        self._rows = rows
        self.fail_times = fail_times
        self.fetch_calls = 0
        self.count_calls = 0
        self._count_override = count_override
        self._expected_count = expected_count

    def fetch(self, table, **params):
        self.fetch_calls += 1
        if self.fetch_calls <= self.fail_times:
            raise RetryableError("simulated transient RFC failure")
        expected = (
            len(self._rows)
            if self._expected_count is self._UNSET
            else self._expected_count
        )
        return list(self._rows), expected

    def count(self, table, **params):
        self.count_calls += 1
        if self._count_override is not None:
            return self._count_override
        return len(self._rows)


class FakeLoader:
    """Idempotent in-memory loader keyed on the primary key."""

    def __init__(self):
        self.store: dict[tuple, dict] = {}

    def upsert(self, table, rows, pk, run_id):
        rows = list(rows)
        for row in rows:
            key = tuple(row[c] for c in pk)
            self.store[key] = {**row, "etl_run_id": run_id}
        return len(rows)

    def count(self, table):
        return len(self.store)


class FakeAudit:
    def __init__(self):
        self.runs: dict[str, dict] = {}
        self._seq = 0

    def open_run(self, source_table, target_table, run_type="FULL", **kw):
        self._seq += 1
        run_id = f"run-{self._seq}"
        self.runs[run_id] = {
            "source_table": source_table,
            "target_table": target_table,
            "run_type": run_type,
            "status": "PARTIAL",
        }
        return run_id

    def close_run(self, run_id, status, rows_extracted=0, rows_loaded=0,
                  rows_rejected=0, error_message=None):
        self.runs[run_id].update(
            status=status,
            rows_extracted=rows_extracted,
            rows_loaded=rows_loaded,
            rows_rejected=rows_rejected,
            error_message=error_message,
        )


class FakeReconciler:
    def __init__(self):
        self.records: list = []

    def record(self, recon_layer, source_table, target_table, result: ReconResult,
               recon_date=None):
        self.records.append(
            {
                "layer": recon_layer,
                "source_table": source_table,
                "target_table": target_table,
                "matched": result.matched,
                "source_count": result.source_count,
                "target_count": result.target_count,
            }
        )
        return result


@pytest.fixture
def fake_source():
    return FakeSource(
        rows=[
            {"bukrs": "1000", "butxt": "Company A"},
            {"bukrs": "2000", "butxt": "Company B"},
        ]
    )


@pytest.fixture
def fake_loader():
    return FakeLoader()


@pytest.fixture
def fake_audit():
    return FakeAudit()


@pytest.fixture
def fake_reconciler():
    return FakeReconciler()


@pytest.fixture
def pg_test_dsn():
    dsn = os.environ.get("ETL_PG_TEST_DSN")
    if not dsn:
        pytest.skip("ETL_PG_TEST_DSN not set; skipping real-PostgreSQL integration test")
    return dsn
