# Changelog

All notable changes to the Cashflow Platform are documented here.

## [Unreleased]

### Added — Step 11 Phase A: ETL Base Framework (Python)

Reusable Python ETL framework under `etl/` that moves SAP-shaped rows into the
`raw_*` staging tables. **Framework only** — no concrete extractors yet
(T001 lands next session once the pattern is reviewed).

- **Config** (`etl/config.py`): Pydantic settings with `ETL_`-prefixed env
  validation; `batch_size=500` (D007), exponential-backoff retry config,
  provenance (`source_system`, `app_user_id`).
- **Connections** (`etl/connections/`): `psycopg2` pool with audit attribution
  via `SET LOCAL "app.user_id"` (PostgreSQL stand-in for MSSQL
  `SESSION_CONTEXT`); env-backed secret vault stub (Azure Key Vault later).
- **Source abstraction** (`etl/sources/`): `SourceAdapter` ABC with
  `PostgresSeedSource` (reads seeded `raw_*`, active in dev) and `SapRfcSource`
  (pyrfc stub, raises `NotImplementedError`).
- **Loader** (`etl/loaders/postgres_loader.py`): idempotent `INSERT ... ON
  CONFLICT DO UPDATE` upsert, batched at 500, stamps `etl_run_id` /
  `etl_loaded_at` / `source_system`.
- **Utils** (`etl/utils/`): JSON structured logger; `AuditLogger`
  (`aud_etl_run_log`); `Reconciler` (`aud_reconciliation_result`).
- **Extractor base** (`etl/extractors/base.py`): `BaseRfcExtractor` driving
  open-run → extract/transform/validate/load (with retry) → reconcile →
  close-run; depends only on the `SourceAdapter` seam.
- **Orchestration** (`etl/orchestration/pipeline.py`): sequential pipeline with
  stop-on-critical / continue-on-warning.
- **Tests**: framework unit tests via `pytest --cov=etl`; real-PostgreSQL
  integration tests guarded behind `ETL_PG_TEST_DSN`.

### Added — Docs
- `docs/migration/sap_integration.md` — SourceAdapter seam + SAP/T001 roadmap.
- `docs/migration/mssql_porting_notes.md` — PostgreSQL → MSSQL 2014/2019 deltas.

### Changed
- `CLAUDE.md` — added Database (dev/prod) section, SQL Portability Guidelines,
  and ETL source-abstraction note.
