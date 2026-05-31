# SAP Integration — Source Abstraction & Roadmap

> Status: **Phase A (framework) complete.** No live SAP yet; the ETL reads
> seeded `raw_*` tables in dev. This doc explains the seam that lets a real
> `pyrfc` source drop in later without touching extractor code.

## The single seam: `SourceAdapter`

`BaseRfcExtractor` depends only on the `SourceAdapter` interface
(`etl/sources/base.py`) — never on `pyrfc` or `psycopg2` directly:

```python
class SourceAdapter(ABC):
    def fetch(self, table: str, **params) -> Iterable[dict]: ...
    def count(self, table: str, **params) -> int: ...
```

| Adapter | File | Status | Use |
|---|---|---|---|
| `PostgresSeedSource` | `etl/sources/postgres_seed.py` | **Active (dev)** | Reads seeded `raw_*` rows so the pipeline moves real data and reconciliation has real counts |
| `SapRfcSource` | `etl/sources/sap_rfc.py` | **Stub** (raises `NotImplementedError`) | Future `pyrfc` + SNC extraction (Phase 5) |

Swapping sources is a one-line change at the call site:

```python
# dev
extractor = T001Extractor(source=PostgresSeedSource())
# future prod
extractor = T001Extractor(source=SapRfcSource(conn_params, rfc_name="Z_RFC_T001_FULL"))
```

## Implementing `SapRfcSource` later

When the SAP landscape + `Z_RFC_*` function modules exist:
1. Add `pyrfc` to `requirements.txt` (needs the SAP NW RFC SDK installed).
2. Implement `fetch()`/`count()` using a pooled `pyrfc.Connection` with SNC,
   mapping RFC table parameters → row dicts keyed by SAP field name.
3. Classify transient RFC errors as `RetryableError` so the extractor's backoff
   handles them.
4. No change needed in `BaseRfcExtractor`, loaders, audit, or reconciliation.

## Next session — T001 extractor (Phase B)

First concrete extractor, chosen because it is smallest (~1K rows), has no
upstream dependency, and is master data (safe to run anytime):

- `etl/extractors/rfc_t001.py` → `T001Extractor(BaseRfcExtractor)` with
  `source_table="t001"`, `target_table="raw_t001"`, `primary_key=("bukrs",)`.
- `transform()`: SAP date `YYYYMMDD` → ISO where applicable; trim CHAR padding.
- Fields per `sql/01_ddl_raw.sql` (`raw_t001`) and `docs/sap-data-sources.md`.
- Tests in `etl/tests/test_extractors/test_rfc_t001.py` (happy path, empty
  result, transform correctness, idempotency).

Order for subsequent modules (after T001 review locks the pattern):
T003 → SKB1 → LFA1 → KNA1 (simple full extracts), then BSEG/BKPF.
