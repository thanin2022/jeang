"""SourceAdapter — the single abstraction seam over data origin.

``BaseRfcExtractor`` depends only on this interface, never on ``pyrfc`` or
``psycopg2`` directly. Today the concrete adapter reads seeded ``raw_*``
tables (:class:`~etl.sources.postgres_seed.PostgresSeedSource`); a future
:class:`~etl.sources.sap_rfc.SapRfcSource` slots in unchanged.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Iterable


class SourceAdapter(ABC):
    """Abstract source of SAP-shaped rows for one logical table/RFC."""

    @abstractmethod
    def fetch(self, table: str, **params: Any) -> tuple[Iterable[dict], int | None]:
        """Return ``(rows, expected_count)`` for ``table``.

        ``rows`` is an iterable of dicts keyed by column/field name.
        ``expected_count`` is the source's authoritative row count when the
        adapter can determine it cheaply *in the same round trip* (e.g.
        PostgreSQL ``COUNT(*)``, or SAP's ``CALL_FUNCTION_BEGIN`` TABNAME row
        count). Return ``None`` when the adapter cannot pre-count; the caller
        then falls back to :meth:`count`.

        Returning the count alongside the rows avoids a second, racy lookup
        (important once the source is a remote SAP RFC).
        """
        raise NotImplementedError

    @abstractmethod
    def count(self, table: str, **params: Any) -> int:
        """Fallback source row count for ``table`` (reconciliation).

        Only invoked when :meth:`fetch` returns ``expected_count is None``.
        """
        raise NotImplementedError
