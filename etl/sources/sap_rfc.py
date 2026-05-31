"""SAP RFC source — future implementation stub.

When the SAP landscape and the ``Z_RFC_*`` function modules are available
(Phase 5), implement :meth:`fetch`/:meth:`count` here using ``pyrfc`` with
SNC. Until then every call raises :class:`NotImplementedError` so wiring this
adapter by mistake fails loudly rather than silently returning no rows.
"""

from __future__ import annotations

from typing import Any, Iterable

from etl.sources.base import SourceAdapter


class SapRfcSource(SourceAdapter):
    """Placeholder for a ``pyrfc``-backed SAP source (not yet wired)."""

    def __init__(self, *_args: Any, **_kwargs: Any) -> None:
        # Intentionally accepts any args so the future signature
        # (connection params, RFC name map) does not break call sites now.
        self._args = _args
        self._kwargs = _kwargs

    def fetch(self, table: str, **params: Any) -> tuple[Iterable[dict], int | None]:
        raise NotImplementedError(
            "SAP RFC integration pending. fetch() must return (rows_iterable, expected_count). "
            "Real SAP RFC modules typically report total count via the TABNAME parameter in "
            "CALL_FUNCTION_BEGIN. See docs/migration/sap_integration.md"
        )

    def count(self, table: str, **params: Any) -> int:
        raise NotImplementedError(
            "SapRfcSource is not implemented yet; use PostgresSeedSource in dev."
        )
