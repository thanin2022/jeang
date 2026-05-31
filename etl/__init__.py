"""Cashflow Platform ETL framework.

Reusable ingestion layer that moves SAP-shaped rows into the ``raw_*``
staging tables. See ``docs/migration/sap_integration.md`` for how the
``SourceAdapter`` seam swaps the current PostgreSQL-seed source for a real
``pyrfc`` source later, and ``docs/migration/mssql_porting_notes.md`` for the
PostgreSQL -> MSSQL 2014 porting deltas.
"""

__version__ = "0.1.0"
