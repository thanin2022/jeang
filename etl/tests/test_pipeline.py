"""Pipeline orchestration tests."""

from __future__ import annotations

from etl.config import EtlSettings
from etl.extractors.base import BaseRfcExtractor, RetryableError
from etl.orchestration.pipeline import Pipeline
from etl.tests.conftest import FakeAudit, FakeLoader, FakeReconciler, FakeSource


def _settings():
    return EtlSettings(retry_attempts=1, retry_base_seconds=0.0)


class _Extractor(BaseRfcExtractor):
    source_table = "t001"
    target_table = "raw_t001"
    primary_key = ("bukrs",)


def _make(source):
    return _Extractor(
        source=source,
        loader=FakeLoader(),
        audit=FakeAudit(),
        reconciler=FakeReconciler(),
        settings=_settings(),
    )


def test_pipeline_runs_all_on_success():
    p = Pipeline([_make(FakeSource(rows=[{"bukrs": "1000"}])),
                  _make(FakeSource(rows=[{"bukrs": "2000"}]))])
    report = p.run()
    assert report.ok
    assert len(report.results) == 2


def test_pipeline_stops_on_critical(monkeypatch):
    monkeypatch.setattr("etl.extractors.base.time.sleep", lambda d: None)
    failing = _make(FakeSource(rows=[{"bukrs": "1000"}], fail_times=9))
    never = _make(FakeSource(rows=[{"bukrs": "2000"}]))

    p = Pipeline([failing, never], stop_on_critical=True)
    report = p.run()

    assert not report.ok
    assert len(report.failures) == 1
    assert report.failures[0][0] == "raw_t001"
    assert len(report.results) == 0  # second extractor never ran


def test_pipeline_continue_on_critical(monkeypatch):
    monkeypatch.setattr("etl.extractors.base.time.sleep", lambda d: None)
    failing = _make(FakeSource(rows=[{"bukrs": "1000"}], fail_times=9))
    ok = _make(FakeSource(rows=[{"bukrs": "2000"}]))

    p = Pipeline([failing, ok], stop_on_critical=False)
    report = p.run()

    assert len(report.failures) == 1
    assert len(report.results) == 1  # second extractor still ran
