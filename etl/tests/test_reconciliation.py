"""Reconciler + ReconResult tests."""

from __future__ import annotations

from etl.tests._fakes import FakePool
from etl.utils.reconciliation import ReconResult, Reconciler


def test_recon_result_count_match():
    assert ReconResult(5, 5).matched is True
    assert ReconResult(5, 4).matched is False


def test_recon_result_sum_match():
    assert ReconResult(2, 2, source_sum=10.001, target_sum=10.004).matched is True
    assert ReconResult(2, 2, source_sum=10.0, target_sum=11.0).matched is False


def test_reconciler_records_row():
    pool = FakePool()
    rec = Reconciler(pool=pool)
    result = rec.record("L1_RAW_LOAD", "t001", "raw_t001", ReconResult(3, 3))

    assert result.matched is True
    sql, params = pool.executed[0]
    assert "INSERT INTO aud_reconciliation_result" in sql
    assert "L1_RAW_LOAD" in params
    assert "t001" in params
