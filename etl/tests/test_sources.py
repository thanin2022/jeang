"""PostgresSeedSource SQL-shape tests (no real DB)."""

from __future__ import annotations

import pytest

from etl.sources.postgres_seed import PostgresSeedSource, _safe_identifier
from etl.tests._fakes import FakePool


def test_fetch_returns_rows_and_count():
    # FakeCursor.description exposes bukrs, butxt + 3 audit cols; fetchall()==[]
    # and fetchone() defaults to (0,) so expected_count == 0.
    pool = FakePool()
    src = PostgresSeedSource(pool=pool, user_id="etl_svc")
    rows, expected_count = src.fetch("raw_t001")

    assert list(rows) == []
    assert expected_count == 0
    # fetch() issues COUNT(*) first (same connection), then SELECT *.
    assert pool.executed[0][0] == "SELECT COUNT(*) FROM raw_t001"
    assert pool.executed[1][0] == "SELECT * FROM raw_t001"
    assert pool.user_ids == ["etl_svc"]


def test_count_returns_int():
    pool = FakePool(fetchone_values=[(7,)])
    src = PostgresSeedSource(pool=pool)
    assert src.count("raw_t001") == 7
    sql, _ = pool.executed[0]
    assert sql == "SELECT COUNT(*) FROM raw_t001"


def test_safe_identifier_accepts_valid():
    assert _safe_identifier("raw_t001") == "raw_t001"


@pytest.mark.parametrize("bad", ["raw_t001;DROP", "raw-t001", "RawT001", "1raw", ""])
def test_safe_identifier_rejects_invalid(bad):
    with pytest.raises(ValueError):
        _safe_identifier(bad)
