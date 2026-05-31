"""Framework tests for the ETL base layer.

Covers: retry/backoff, idempotency, reconciliation mismatch -> PARTIAL,
audit on success + failure, and the source abstraction contract.
"""

from __future__ import annotations

import pytest

from etl.config import EtlSettings
from etl.extractors.base import (
    BaseRfcExtractor,
    RetryableError,
    ValidationError,
)
from etl.sources.base import SourceAdapter
from etl.sources.sap_rfc import SapRfcSource
from etl.tests.conftest import FakeAudit, FakeLoader, FakeReconciler, FakeSource


# Fast settings: no real sleeping during retry tests.
def _settings(**over):
    base = dict(retry_attempts=3, retry_base_seconds=0.0)
    base.update(over)
    return EtlSettings(**base)


class T001LikeExtractor(BaseRfcExtractor):
    source_table = "t001"
    target_table = "raw_t001"
    primary_key = ("bukrs",)


def _make(source, loader=None, audit=None, recon=None, settings=None):
    return T001LikeExtractor(
        source=source,
        loader=loader or FakeLoader(),
        audit=audit or FakeAudit(),
        reconciler=recon or FakeReconciler(),
        settings=settings or _settings(),
    )


# --- configuration ------------------------------------------------------
def test_retry_delays_are_exponential():
    s = _settings(retry_base_seconds=2.0, retry_attempts=3)
    assert s.retry_delays() == [2.0, 4.0, 8.0]


# --- retry --------------------------------------------------------------
def test_retry_succeeds_after_transient_failures(monkeypatch):
    sleeps: list[float] = []
    monkeypatch.setattr("etl.extractors.base.time.sleep", lambda d: sleeps.append(d))

    source = FakeSource(rows=[{"bukrs": "1000"}], fail_times=2)
    extractor = _make(source, settings=_settings(retry_base_seconds=2.0))

    result = extractor.run()

    assert source.fetch_calls == 3  # failed twice, succeeded on 3rd
    assert sleeps == [2.0, 4.0]  # slept before attempts 2 and 3
    assert result.status == "SUCCESS"


def test_retry_exhausted_marks_failed(monkeypatch):
    monkeypatch.setattr("etl.extractors.base.time.sleep", lambda d: None)
    audit = FakeAudit()
    source = FakeSource(rows=[{"bukrs": "1000"}], fail_times=5)  # always fails
    extractor = _make(source, audit=audit)

    with pytest.raises(RetryableError):
        extractor.run()

    (run,) = audit.runs.values()
    assert run["status"] == "FAILED"
    assert "transient" in run["error_message"]


# --- idempotency --------------------------------------------------------
def test_idempotent_double_run(monkeypatch):
    monkeypatch.setattr("etl.extractors.base.time.sleep", lambda d: None)
    loader = FakeLoader()
    rows = [{"bukrs": "1000", "butxt": "A"}, {"bukrs": "2000", "butxt": "B"}]

    _make(FakeSource(rows=rows), loader=loader).run()
    count_after_first = loader.count("raw_t001")
    _make(FakeSource(rows=rows), loader=loader).run()
    count_after_second = loader.count("raw_t001")

    assert count_after_first == 2
    assert count_after_second == 2  # no duplicates on re-run


# --- reconciliation -----------------------------------------------------
def test_reconciliation_mismatch_marks_partial():
    audit = FakeAudit()
    recon = FakeReconciler()
    # fetch() reports expected_count=5 but only 2 rows are loaded -> mismatch.
    source = FakeSource(
        rows=[{"bukrs": "1000"}, {"bukrs": "2000"}], expected_count=5
    )
    extractor = _make(source, audit=audit, recon=recon)

    result = extractor.run()

    assert result.status == "PARTIAL"
    assert result.reconciled is False
    assert recon.records[0]["matched"] is False
    assert recon.records[0]["source_count"] == 5
    assert recon.records[0]["target_count"] == 2
    (run,) = audit.runs.values()
    assert run["status"] == "PARTIAL"
    # fetch() supplied expected_count, so the fallback count() is never called.
    assert source.count_calls == 0


def test_reconciliation_falls_back_to_count_when_unknown():
    # Adapter cannot pre-count (expected_count=None) -> extractor calls count().
    source = FakeSource(rows=[{"bukrs": "1000"}], expected_count=None)
    result = _make(source).run()

    assert result.status == "SUCCESS"
    assert source.count_calls == 1


def test_reconciliation_match_marks_success():
    extractor = _make(FakeSource(rows=[{"bukrs": "1000"}]))
    result = extractor.run()
    assert result.status == "SUCCESS"
    assert result.reconciled is True


# --- audit success path -------------------------------------------------
def test_audit_records_counts_on_success():
    audit = FakeAudit()
    extractor = _make(FakeSource(rows=[{"bukrs": "1000"}, {"bukrs": "2000"}]), audit=audit)
    extractor.run()
    (run,) = audit.runs.values()
    assert run["status"] == "SUCCESS"
    assert run["rows_extracted"] == 2
    assert run["rows_loaded"] == 2


# --- validation ---------------------------------------------------------
def test_validation_rejects_missing_pk(monkeypatch):
    monkeypatch.setattr("etl.extractors.base.time.sleep", lambda d: None)
    audit = FakeAudit()
    source = FakeSource(rows=[{"bukrs": None, "butxt": "bad"}])
    extractor = _make(source, audit=audit)

    with pytest.raises(ValidationError):
        extractor.run()
    (run,) = audit.runs.values()
    assert run["status"] == "FAILED"


def test_extractor_requires_metadata():
    class Incomplete(BaseRfcExtractor):
        pass  # missing source_table/target_table/primary_key

    with pytest.raises(ValueError):
        Incomplete(source=FakeSource(rows=[]))


# --- source abstraction contract ----------------------------------------
def test_sap_rfc_source_not_implemented():
    src = SapRfcSource()
    with pytest.raises(NotImplementedError):
        list(src.fetch("t001"))
    with pytest.raises(NotImplementedError):
        src.count("t001")


def test_postgres_seed_source_is_virtual_subclass():
    from etl.sources.postgres_seed import PostgresSeedSource

    assert issubclass(PostgresSeedSource, SourceAdapter)


def test_postgres_seed_rejects_unsafe_identifier():
    from etl.sources.postgres_seed import _safe_identifier

    with pytest.raises(ValueError):
        _safe_identifier("raw_t001; DROP TABLE x")
