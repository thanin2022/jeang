# MSSQL Porting Notes (PostgreSQL dev → MSSQL 2014/2019 prod)

> The ETL framework targets **PostgreSQL via psycopg2** in dev (port 5433).
> MSSQL 2014/2019 is the prod target (planned Phase 5). This file lists every
> PostgreSQL-specific construct the ETL uses and its T-SQL replacement, so the
> port is a checklist, not an investigation.

## 1. Idempotent upsert — `ON CONFLICT` → `MERGE`

`etl/loaders/postgres_loader.py` uses:

```sql
INSERT INTO raw_t001 (...) VALUES (...)
ON CONFLICT (bukrs) DO UPDATE SET butxt = EXCLUDED.butxt, ...
```

T-SQL has no `ON CONFLICT`. Port to `MERGE`:

```sql
MERGE raw_t001 AS tgt
USING (VALUES (...)) AS src (bukrs, butxt, ...)
   ON tgt.bukrs = src.bukrs
WHEN MATCHED THEN UPDATE SET tgt.butxt = src.butxt, ...
WHEN NOT MATCHED THEN INSERT (...) VALUES (...);
```

> Caution: SQL Server `MERGE` has documented concurrency/bug caveats — consider
> a `BEGIN TRAN; UPDATE ...; INSERT ... WHERE NOT EXISTS` pattern if issues arise.

## 2. Audit attribution — GUC → `SESSION_CONTEXT`

`etl/connections/postgres.py` issues per-transaction:

```sql
SELECT set_config('app.user_id', %s, true);   -- SET LOCAL
-- read back: current_setting('app.user_id', true)
```

MSSQL equivalent:

```sql
EXEC sys.sp_set_session_context @key = N'app.user_id', @value = @user, @read_only = 0;
-- read back: SESSION_CONTEXT(N'app.user_id')
```

Note: `SESSION_CONTEXT` is **session-scoped**, not transaction-scoped — reset
between runs or rely on connection-pool reset.

## 3. Identity / surrogate keys — `BIGSERIAL` → `IDENTITY`

`aud_reconciliation_result.recon_id BIGSERIAL` → `BIGINT IDENTITY(1,1)`
(already noted in DECISIONS D002 for `raw_mdtb`/`raw_cosp`).

## 4. Timestamps / dates

| PostgreSQL | MSSQL |
|---|---|
| `CURRENT_TIMESTAMP` | `SYSUTCDATETIME()` / `GETDATE()` |
| `CURRENT_DATE` | `CAST(GETDATE() AS date)` |
| `TIMESTAMP` column type | `DATETIME2` |
| `COALESCE(%s, CURRENT_DATE)` (recon) | same, with `CAST(GETDATE() AS date)` |

## 5. Driver / DSN — psycopg2 → pyodbc

- Swap `psycopg2.pool.SimpleConnectionPool` for a `pyodbc` connection (pool via
  the ODBC driver / `pyodbc.pooling`).
- Param placeholder: psycopg2 uses `%s`; **pyodbc uses `?`**. The loader's
  placeholder string must change. Centralized in `PostgresLoader`; a future
  `MssqlLoader` should subclass/parameterize it.
- DSN: `DRIVER={ODBC Driver 18 for SQL Server};SERVER=...;DATABASE=...;UID=...;PWD=...`.
- Enable `pyodbc>=5.1` in `etl/requirements.txt` (currently commented).

## 6. Misc

- Bind-parameter limit: PostgreSQL caps at 65,535 (drove `batch_size=500`, D007).
  MSSQL caps at **2,100 parameters per statement** — re-tune `batch_size` down
  for wide tables (e.g. 36-col table → ~58 rows/batch max). **Action: make
  `batch_size` table-aware or lower the default when porting.**
- The loader reads `cursor.description` for column order, so `SELECT *` ordering
  needs no change.
- Identifier quoting: PostgreSQL `"x"` vs MSSQL `[x]` — the ETL validates
  identifiers with a strict regex and never quotes, so plain names port as-is.
