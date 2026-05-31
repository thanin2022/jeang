# Cashflow Platform

Enterprise cashflow forecasting and SAP integration platform.

## Stack

- Frontend: React
- Backend: Node.js
- Database (Dev): PostgreSQL 15+ via psycopg2 / Prisma (port 5433)
- Database (Prod target): MSSQL 2014/2019 — migration planned for Phase 5
- SAP Integration: Python + RFC
- Monorepo structure

## Database

- **Dev** runs PostgreSQL (single `public` schema, prefix naming: `raw_t001`,
  `aud_etl_run_log` — D008). DDL in `sql/` is kept MSSQL-portable.
- **Prod target** is MSSQL 2014/2019. See
  `docs/migration/mssql_porting_notes.md` for every PostgreSQL construct that
  must change (MERGE, SESSION_CONTEXT, IDENTITY, datetime fns, pyodbc DSN,
  2,100-param limit).
- ETL audit attribution uses `SET LOCAL "app.user_id"` +
  `current_setting('app.user_id')` (the PostgreSQL stand-in for MSSQL
  `SESSION_CONTEXT`).

## SQL Portability Guidelines

- Prefer standard SQL; avoid PostgreSQL-only syntax unless necessary (e.g. no
  JSONB when a plain column works).
- Any PostgreSQL-specific construct (UPSERT, GUC attribution, BIGSERIAL,
  datetime functions) must be recorded in `docs/migration/mssql_porting_notes.md`.
- ETL row writes must be **idempotent** (re-run = identical rows) and stamp
  `etl_run_id` / `etl_loaded_at` / `source_system`.

## ETL Source Abstraction

- ETL extractors depend on the `SourceAdapter` seam (`etl/sources/base.py`),
  never on `pyrfc`/`psycopg2` directly. Dev uses `PostgresSeedSource` (reads
  seeded `raw_*`); real SAP (`SapRfcSource`) is a stub until Phase 5. See
  `docs/migration/sap_integration.md`.
- Run ETL tests from inside `etl/`: `.venv/Scripts/python -m pytest --cov=etl`.

## Core Rules

- Keep implementations simple
- Prefer incremental sync
- Never modify production SQL without confirmation
- Do not refactor unrelated files
- Match existing coding style
- Avoid unnecessary abstractions

## Architecture

- SAP tables sync into MSSQL staging tables
- Backend reads only from MSSQL
- No direct SAP queries from frontend
- Use batch processing for large SAP tables

## Use Skills

Use karpathy-mindset for:
- architecture decisions
- refactoring
- ML logic
- teaching mode
- debugging
- system design

## Important

Always read DECISIONS.md before:
- architecture changes
- refactoring
- dependency upgrades
- database changes
- API redesign