"""AuditLogger SQL-shape tests (no real DB)."""

from __future__ import annotations

import pytest

from etl.tests._fakes import FakePool
from etl.utils.audit import AuditLogger


def test_open_run_inserts_partial_status():
    pool = FakePool()
    audit = AuditLogger(pool=pool, user_id="etl_svc")
    run_id = audit.open_run("t001", "raw_t001", "FULL")

    assert len(run_id) == 36  # UUID4
    sql, params = pool.executed[0]
    assert "INSERT INTO aud_etl_run_log" in sql
    assert "'PARTIAL'" in sql  # opens as PARTIAL until closed
    assert run_id in params
    assert pool.user_ids == ["etl_svc"]


def test_open_run_rejects_bad_run_type():
    audit = AuditLogger(pool=FakePool())
    with pytest.raises(ValueError):
        audit.open_run("t001", "raw_t001", "BOGUS")


def test_close_run_updates_counts():
    pool = FakePool()
    audit = AuditLogger(pool=pool)
    audit.close_run("r1", "SUCCESS", rows_extracted=10, rows_loaded=9, rows_rejected=1)

    sql, params = pool.executed[0]
    assert "UPDATE aud_etl_run_log" in sql
    assert "run_ended_at = CURRENT_TIMESTAMP" in sql
    assert "SUCCESS" in params
    assert "r1" in params


def test_close_run_rejects_bad_status():
    audit = AuditLogger(pool=FakePool())
    with pytest.raises(ValueError):
        audit.close_run("r1", "DONE")
