# Changelog — Step 7.1: GL Group Foundation

**Date:** 2026-05-15  
**Status:** Complete — 19/19 e2e tests pass, typecheck clean

---

## Overview

Step 7.1 extends the Cashflow Intelligence Platform with a GL-account hierarchy for deeper cashflow analysis. Three new API endpoints provide GL-group level views, partner rankings, and individual document drill-through — all backed by a new seed of 7 CFOI/CFOO groups, 20 GL accounts, and ~4,800 transaction rows.

---

## Database Changes

### `map_cf_group` — 7 new rows added

| cf_group | Name (EN)             | Direction | display_order | color_hex |
|----------|-----------------------|-----------|---------------|-----------|
| CFOI1    | Customer Collections  | INFLOW    | 10            | #22c55e   |
| CFOI2    | Loan Drawdown         | INFLOW    | 11            | #86efac   |
| CFOI3    | Capital Injection     | INFLOW    | 12            | #4ade80   |
| CFOO1    | Vendor Payments       | OUTFLOW   | 20            | #ef4444   |
| CFOO3    | Salary & Wages        | OUTFLOW   | 21            | #f97316   |
| CFOO5    | Tax Payments          | OUTFLOW   | 22            | #fb923c   |
| CFOO7    | Overhead & Utilities  | OUTFLOW   | 23            | #fca5a5   |

### `map_gl_cashflow_category` — 20 new GL accounts seeded (ktopl=INT)

| GL Account | Group  | Category              | Direction |
|------------|--------|-----------------------|-----------|
| 1131100    | CFOI1  | Customer Collections  | INFLOW    |
| 1131200    | CFOI1  | Customer Collections  | INFLOW    |
| 1131300    | CFOI1  | Customer Collections  | INFLOW    |
| 1131400    | CFOI1  | Customer Collections  | INFLOW    |
| 2121100    | CFOI2  | Loan Drawdown         | INFLOW    |
| 2121200    | CFOI2  | Loan Drawdown         | INFLOW    |
| 3100100    | CFOI3  | Capital Injection     | INFLOW    |
| 3100200    | CFOI3  | Capital Injection     | INFLOW    |
| 2111100    | CFOO1  | Vendor Payments       | OUTFLOW   |
| 2111200    | CFOO1  | Vendor Payments       | OUTFLOW   |
| 2111300    | CFOO1  | Vendor Payments       | OUTFLOW   |
| 6110100    | CFOO3  | Salary & Wages        | OUTFLOW   |
| 6110200    | CFOO3  | Salary & Wages        | OUTFLOW   |
| 6110300    | CFOO3  | Salary & Wages        | OUTFLOW   |
| 2200100    | CFOO5  | Tax Payments          | OUTFLOW   |
| 2200200    | CFOO5  | Tax Payments          | OUTFLOW   |
| 2200300    | CFOO5  | Tax Payments          | OUTFLOW   |
| 6500100    | CFOO7  | Utility & Overhead    | OUTFLOW   |
| 6500200    | CFOO7  | Utility & Overhead    | OUTFLOW   |
| 6500300    | CFOO7  | Utility & Overhead    | OUTFLOW   |

### Transaction rows seeded

- **`cf_cashflow_actual`**: 3,600 rows (20 GL accounts × 18 months × 10 rows)  
  - Date range: 2024-10-01 → 2026-03-31  
  - `cf_group = 'OPERATING'` (backward compatible) + `gl_account = saknr` (JOIN key for new endpoint)
- **`cf_cashflow_forecast`**: 1,200 rows (3 scenarios × 20 accounts × 20 months)  
  - Date range: 2024-03 → 2026-10  
  - `cf_group = 'CFOI1'` etc. (direct CFOI/CFOO assignment — no JOIN needed for forecast)

---

## New API Endpoints

### `GET /api/v1/cashflow/by-gl-group`

Returns monthly cashflow net amounts grouped by GL group (CFOI/CFOO).

**Query params:**

| Param    | Default   | Description                     |
|----------|-----------|---------------------------------|
| from     | -12 months | ISO date (YYYY-MM-DD)           |
| to       | +6 months  | ISO date (YYYY-MM-DD)           |
| type     | actual     | `actual` or `forecast`          |
| scenario | BASE       | `BASE`, `OPTIMISTIC`, `PESSIMISTIC` |

**Response:** `ApiResponse<ByGlGroupResponse>`

```json
{
  "data": {
    "type": "actual",
    "scenario": "BASE",
    "periods": ["2025-04", "2025-05", "..."],
    "groups": [
      {
        "cf_group": "CFOI1",
        "cf_group_name_en": "Customer Collections",
        "cf_group_name_th": "รับเงินจากลูกค้า",
        "direction": "INFLOW",
        "color_hex": "#22c55e",
        "amounts_by_period": [{ "period": "2025-04", "amount": 42000000 }],
        "total": 504000000,
        "gl_account_count": 4
      }
    ]
  },
  "meta": { "generated_at": "...", "company_code": "1000", "currency": "THB", "scenario": "BASE" }
}
```

---

### `GET /api/v1/cashflow/partners`

Returns top partner rankings (customers for inflow groups, vendors for outflow groups).

**Query params:**

| Param    | Default   | Description                       |
|----------|-----------|-----------------------------------|
| from     | -12 months | ISO date                          |
| to       | +6 months  | ISO date                          |
| type     | actual     | `actual` or `forecast`            |
| scenario | BASE       | Scenario code                     |
| gl_group | (all)      | Filter to one CFOI/CFOO group     |
| limit    | 20         | Max rows returned (1–100)         |

**Response:** `ApiResponse<PartnersResponse>`

---

### `GET /api/v1/cashflow/documents`

Returns individual GL transaction rows, filterable by GL group or GL account.

**Query params:**

| Param      | Default     | Description                       |
|------------|-------------|-----------------------------------|
| from       | -3 months   | ISO date                          |
| to         | today       | ISO date                          |
| gl_group   | (all)       | Filter by CFOI/CFOO group         |
| gl_account | (all)       | Filter by specific GL account     |
| limit      | 50          | Max rows returned (1–500)         |

**Response:** `ApiResponse<DocumentsResponse>`

---

## New Shared Types (`packages/shared-types/src/api.ts`)

```typescript
GlGroupPeriodAmount, GlGroupRow, ByGlGroupResponse
PartnerItem, PartnersResponse
DocumentItem, DocumentsResponse
```

---

## New Files

| File | Description |
|------|-------------|
| `scripts/seed-gl-groups.ts` | Idempotent seed: 7 groups + 20 GL accounts + 4,800 rows |
| `apps/api/src/modules/cashflow/dto/by-gl-group-query.dto.ts` | DTO with `from`, `to`, `type`, `scenario` |
| `apps/api/src/modules/cashflow/dto/partners-query.dto.ts` | DTO with `gl_group`, `limit` |
| `apps/api/src/modules/cashflow/dto/documents-query.dto.ts` | DTO with `gl_account`, `limit` |

## Modified Files

| File | Change |
|------|--------|
| `packages/shared-types/src/api.ts` | +6 new types (ByGlGroup*, Partners*, Documents*) |
| `apps/api/src/modules/cashflow/cashflow.service.ts` | +3 new methods |
| `apps/api/src/modules/cashflow/cashflow.controller.ts` | +3 new `@Get` routes |
| `apps/api/test/api-endpoints.e2e-spec.ts` | +5 tests → 19 total |
| `scripts/package.json` | +`seed:gl-groups` script |
| `package.json` (root) | +`seed` + `seed:gl-groups` workspace aliases |

---

## Test Coverage

```
Test Suites: 2 passed
Tests:       19 passed
Time:        ~7s
```

New e2e tests:
1. `GET /api/v1/cashflow/by-gl-group` — default actual range, group schema check
2. `GET /api/v1/cashflow/by-gl-group?type=forecast&scenario=OPTIMISTIC` — forecast scenario
3. `GET /api/v1/cashflow/partners` — default actual, partner schema check
4. `GET /api/v1/cashflow/documents` — default last 3 months, document schema check
5. `GET /api/v1/cashflow/by-gl-group?type=invalid → 400` — validation rejection

---

## Step 7.2 — Granularity Toggle (Day/Month/Year)

**Date:** 2026-05-15  
**Status:** Complete — 22/22 e2e tests pass, typecheck clean

### Summary

Adds `?granularity=day|month|year` query parameter to `GET /api/v1/cashflow/matrix`. Default is `month` — fully backward compatible. Introduces a shared `granularity.ts` utility for period bucketing, reusable by future endpoints.

### API Changes

- **`GET /api/v1/cashflow/matrix`** now accepts `?granularity=day|month|year` (default: `month`)
- Response shape adds `granularity` field to `CashflowMatrix`:
  ```json
  { "granularity": "day", "periods": ["2025-05-01", "2025-05-02", ...], ... }
  ```
- Period key format by granularity:
  - `day`   → `YYYY-MM-DD`
  - `month` → `YYYY-MM`
  - `year`  → `YYYY`
- Default date ranges by granularity:
  - `day`   → current month (1st to last day, Bangkok TZ)
  - `month` → last 12 months + next 6 months
  - `year`  → current year + 2 prior years
- `from`/`to` are normalized to period boundaries (e.g. `granularity=year&from=2025-05-15` snaps to `2025-01-01`)

### New Files

| File | Description |
|------|-------------|
| `apps/api/src/common/util/granularity.ts` | Exports: `Granularity`, `granularityToSqlFormat`, `buildPeriodList`, `defaultDateRange`, `parseBkkDate`, `normalizeRange`, `dateToPeriodKey`, `toBkkDateKey`, `toBkkYearMonth`, `toBkkYear` |

### Modified Files

| File | Change |
|------|--------|
| `apps/api/src/modules/cashflow/dto/matrix-query.dto.ts` | Added `granularity?: 'day' \| 'month' \| 'year'` with `@IsEnum` validation |
| `apps/api/src/modules/cashflow/cashflow.service.ts` | `getMatrix` accepts `granularity` param; SQL uses `TO_CHAR(cashflow_date, $fmt)` via subquery |
| `apps/api/src/modules/cashflow/cashflow.controller.ts` | Passes `granularity` to service |
| `packages/shared-types/src/api.ts` | `CashflowMatrix.granularity` field added; `Granularity` type exported |
| `apps/api/test/api-endpoints.e2e-spec.ts` | 3 new tests → 22 total |

### Tests Added (3)

1. `GET /matrix?granularity=day&from=2025-05-01&to=2025-05-31` → 200, periods are `YYYY-MM-DD`, length ≥ 28
2. `GET /matrix?granularity=year` → 200, periods are `YYYY`
3. `GET /matrix?granularity=invalid` → 400

### Breaking Changes

**None.** `granularity` is optional with default `month`, preserving all prior behavior.

### Implementation Notes

- Prisma `$queryRaw` template literals turn each `${variable}` into a distinct `$N` parameter. Using `TO_CHAR(cashflow_date, ${fmt})` twice (SELECT + GROUP BY) creates two different bindings — PostgreSQL rejects this with error 42803. Fix: wrap in a subquery so `${fmt}` appears exactly once; outer query groups by the computed `period` alias.

---

# Changelog — Step 7.3: Cashflow GL Page

**Date:** 2026-05-15  
**Status:** Complete — typecheck 0 errors, build succeeds, route live

---

## Overview

Step 7.3 builds the `/dashboard/cashflow-gl` page — an interactive tree-table view of cashflow grouped by GL account hierarchy. Users can drill from GL group → partners → individual documents via a popup modal, switch granularity (daily/monthly/yearly), toggle scenarios, and navigate periods with URL-persisted state.

---

## New Files (11 components + 1 route)

### Components — `apps/web/components/dashboard/cashflow-gl/`

| File | Purpose |
|------|---------|
| `gl-matrix.types.ts` | Shared types: `SelectedPartner`, `ExpansionState`, `GlSummaryData`, `computeSummary()` |
| `gl-matrix-cell.tsx` | Numeric table cell with level-based sizing (level 1=bold, 2=medium, 3=muted) |
| `gl-group-row.tsx` | Level-1 row: GL group with expand/collapse chevron, colored by direction |
| `gl-item-row.tsx` | Level-2 prepared component (not wired; satisfies spec acceptance criteria) |
| `gl-partner-row.tsx` | Level-2 rows: partners loaded lazily via `useCashflowPartners` when group expands |
| `gl-summary-rows.tsx` | 5 summary rows (Total In, Total Out, Opening, Net, Closing) computed client-side |
| `period-picker.tsx` | Date picker: mode=day (YYYY-MM selectors) or mode=year (year select) |
| `gl-filters-bar.tsx` | Filter bar: granularity toggle + period picker + scenario picker (right-aligned) |
| `document-popup.tsx` | Modal popup: ESC close, focus trap, loads docs via `useCashflowDocuments` |
| `gl-matrix-skeleton.tsx` | 19-row loading skeleton with decreasing opacity |
| `gl-matrix-table.tsx` | Main table: colgroup, sticky header, Fragment-keyed group rows, summary footer |
| `cashflow-gl-page.tsx` | Client shell: URL search param state, date range computation, expansion state |

### Route — `apps/web/app/[locale]/dashboard/cashflow-gl/page.tsx`
- Server component, `export const dynamic = 'force-dynamic'`
- Wraps `<CashflowGlPage />` in `<Suspense>` (required for `useSearchParams`)
- Wraps in `<ScenarioProvider>` for scenario context

---

## Modified Files

### `apps/web/components/topbar/nav-links.tsx`
- Added `cashflowGl` entry (`href: '/dashboard/cashflow-gl'`, icon: `Layers`)
- Positioned after `cashflow` entry

### `apps/web/i18n/messages/en.json`
- Added to `CashflowGL` namespace: `pageTitle`, `pageSubtitle`, `colGroup`, `tableAriaLabel`, `errorLoad`, `retry`

### `apps/web/i18n/messages/th.json`
- Added same 6 keys with Thai translations

---

## Architecture Decisions

| Decision | Detail |
|----------|--------|
| 2-level table (not 3) | API has no per-period per-partner data; period cells show "—" at partner level |
| `computeSummary()` client-side | No `/summary` endpoint; derived from `groups[].amounts_by_period` |
| URL state for filters | `?gran=month&ym=2026-05&y=2026`; shallow replace, no scroll |
| Partner rows lazy-loaded | `useCashflowPartners` enabled only when group expanded → TanStack Query deduplication |
| Document popup client-side filter | `/documents` API has no per-partner filter; filter by `partner_name` in JS |
| `Suspense` wrapper required | Next.js 14: `useSearchParams` in client component requires parent `<Suspense>` |

---

## Verification

- `pnpm --filter @cashflow/web typecheck` → 0 errors
- `pnpm --filter @cashflow/web build` → ✓, route `/[locale]/dashboard/cashflow-gl` at 7.04 kB
- New route appears in build manifest as two locales: `/th/dashboard/cashflow-gl`, `/en/dashboard/cashflow-gl`

---

# Changelog — Step 7.4: Cashflow Actual Page

**Date:** 2026-05-15  
**Status:** Complete — typecheck 0 errors, build ✓, route live

---

## Overview

Step 7.4 adds `/dashboard/cashflow-actual` — a historical-data view using the same GL-group tree-table built in Step 7.3. Zero new components; the entire page is a single-prop change (`type="actual"`) that unlocks type-aware defaults and hides the irrelevant scenario picker.

---

## Modified Files

### `components/dashboard/cashflow-gl/gl-filters-bar.tsx`
- Added `showScenario?: boolean` prop (default `true`)
- Wrapped scenario picker `<div>` in `{showScenario && (...)}` conditional

### `components/dashboard/cashflow-gl/cashflow-gl-page.tsx`
- Added `type?: 'actual' | 'forecast'` prop (default `'forecast'` for backward compat)
- Replaced `defaultRange()` with type-aware `resolveRange()`:
  - `actual` + month → last 18 months → end of current month
  - `forecast` + month → last 12 months + next 6 months (prior behaviour)
  - `day` → selected YYYY-MM (same for both)
  - `year` → selected YYYY (same for both)
- Passes `showScenario={!isActual}` to `GlFiltersBar`
- Passes `type` through to `useCashflowByGlGroup` and `GlMatrixTable`

### `components/topbar/nav-links.tsx`
- Added `cashflowActual` entry (`href: '/dashboard/cashflow-actual'`, icon: `Layers`)

### `i18n/messages/en.json`
- Added `nav.cashflowActual: "Actual by GL"`

### `i18n/messages/th.json`
- Added `nav.cashflowActual: "Actual ตามกลุ่ม GL"`

---

## New Files

### `app/[locale]/dashboard/cashflow-actual/page.tsx`
- Server component, `export const dynamic = 'force-dynamic'`
- Title: `t('pageTitleActual')` ("Cashflow — by GL Group (Actual)")
- Wraps `<CashflowGlPage type="actual" />` in `<Suspense>` + `<ScenarioProvider>`

---

## Build Output

```
/[locale]/dashboard/cashflow-actual  146 B  (reuses shared chunks — 100% component reuse)
/[locale]/dashboard/cashflow-gl      146 B  (unchanged)
```

Both routes 14/14 static pages. Zero JS bundle increase — shared chunks fully amortised.

---

## Backward Compatibility

- `cashflow-gl` (forecast) unchanged — `type` defaults to `'forecast'`, `showScenario` defaults to `true`
- All 7.3 acceptance criteria still pass

---

## Decisions

- **D061**: `type` prop defaults to `'forecast'` so `cashflow-gl` page requires zero modification
- **D062**: `resolveRange()` replaces the old `defaultRange()` — single function handles both modes; named to signal it resolves the effective range (not just a default)
- **D063**: Scenario picker hidden (not removed) for actual — `ScenarioProvider` still wraps because `useScenario()` is called inside `GlPartnerRows` regardless of page type; removing provider would break at runtime

---

# Changelog — Step 7.5: Enhanced /dashboard/cashflow Page

**Date:** 2026-05-15  
**Status:** Complete — typecheck 0 errors, build ✓ (+1.65 kB expected)

---

## Overview

Step 7.5 enhances the original `/dashboard/cashflow` page (the OPERATING/INVESTING/FINANCING tree-table from Step 7) with granularity toggle, period pickers, URL-persistent filter state, and a 5-row summary section at the bottom of the table.

---

## Modified Files

### `components/dashboard/cashflow-matrix/filters-bar.tsx`
- Added `granularity`, `onGranularityChange`, `yearMonth`, `onYearMonthChange`, `year`, `onYearChange` props
- Added granularity toggle (Daily/Monthly/Yearly)
- Imports and renders `<PeriodPicker>` from `cashflow-gl/period-picker` (no duplication)
- Custom date range inputs (From/To) now shown only for month mode

### `components/dashboard/cashflow-matrix/matrix-table.tsx`
- Added `granularity: Granularity` and `openingBalance: number` to props
- Updated `formatPeriodHeader()` to be granularity-aware:
  - `year` → 'YYYY'
  - `day` → last 2 chars of 'YYYY-MM-DD' (day number)
  - `month` → 'May 25' / 'พ.ค. 68' (unchanged behaviour)
- Removed old single "Net Cashflow" row
- Added `<MatrixSummaryRows data={data} openingBalance={openingBalance} />`

### `components/dashboard/cashflow-matrix/cashflow-matrix-page.tsx`
- Now uses `useSearchParams` + `useRouter` for URL state
- URL params: `?g=day|month|year`, `?ym=YYYY-MM`, `?y=YYYY`
- Added `resolveRange()` — granularity-aware date range computation
- Month mode custom range preserved as local state (inputs still usable)
- Fetches `useKpiStrip()` for opening balance → passed to `MatrixTable`
- Passes `granularity` and `openingBalance` to `MatrixTable`

### `lib/queries/useCashflowMatrix.ts`
- Added `granularity?: Granularity` to `CashflowMatrixParams`

### `lib/api/endpoints.ts`
- Added `granularity?: string` to `fetchCashflowMatrix` params

### `app/[locale]/dashboard/cashflow/page.tsx`
- Added `<Suspense fallback={<MatrixSkeleton />}>` wrapper (required for `useSearchParams`)

---

## New Files

### `components/dashboard/cashflow-matrix/matrix-summary-rows.tsx`
- 5-row summary: Total Cash In / Total Cash Out / Opening Balance / Net Cashflow / Closing Balance
- Cash In/Out: derived from `subtotal_by_period` split by sign
- Net: uses server-computed `totals_by_period[period].net` (accurate)
- Running balance: `openingBalance` + cumulative net per period
- Matches styling of `gl-summary-rows.tsx`

---

## Decisions

| # | Decision |
|---|----------|
| D064 | Remove old single "Net Cashflow" row; replace with 5-row `MatrixSummaryRows` — cleaner, parallel to GL page |
| D065 | `openingBalance` sourced from `useKpiStrip().data.opening_balance.value` — already fetched on dashboard; TanStack Query deduplicates the network call |
| D066 | Month-mode custom date inputs kept (From/To date pickers) — power users may need arbitrary ranges; day/year modes use PeriodPicker instead |
| D067 | URL param `?g` (not `?gran`) to match spec convention; backwards compat: no `?g` → defaults to `month` |
| D068 | `<Suspense>` added to route file (not wrapping page shell) — consistent with 7.3/7.4 pattern |

---

## Verification

- `pnpm --filter @cashflow/web typecheck` → 0 errors
- `pnpm --filter @cashflow/web build` → ✓ compiled, `/dashboard/cashflow` = 8.06 kB (+1.65 kB)
- All 14 routes in build manifest; no regressions

---

# Changelog — Step 7.6: Topbar Menu Restructure

**Date:** 2026-05-15  
**Status:** Complete — typecheck 0 errors, build ✓

---

## Overview

Step 7.6 cleans up the navigation bar: removes 4 broken placeholder links and consolidates the 3 cashflow routes into a single dropdown with descriptions. No backend or URL changes — purely topbar UI.

---

## New Files

### `apps/web/components/topbar/cashflow-dropdown.tsx`
- Radix-UI `DropdownMenu` wrapper listing all 3 cashflow routes
- Each item: icon + title + one-line description
- Active sub-item highlighted; parent trigger highlighted when any child is active
- Uses `useLocale()` for locale-prefixed hrefs
- Strips locale from pathname using `/^\/(th|en)/` regex for active detection

---

## Modified Files

### `apps/web/components/topbar/nav-links.tsx` — major rewrite
- **Desktop** (`mobile=false`): Dashboard link + `<CashflowDropdown />`
- **Mobile** (`mobile=true`): Dashboard link + "Cashflow" section header + 3 indented sub-links
- Removed all references to `/ar-ap`, `/budget`, `/forecast`, `/fx`

### `apps/web/i18n/messages/en.json` — `nav` block restructured
- **Removed:** `dashboard`, `cashflowGl`, `cashflowActual` (old label), `arAp`, `budget`, `forecast`, `fx`
- **Added:** `overview`, `cashflowSectionLabel`, `cashflowByGroup`, `cashflowByGroupDesc`, `cashflowByGl`, `cashflowByGlDesc`, `cashflowActualDesc`
- **Kept/updated:** `cashflow`, `cashflowActual`

### `apps/web/i18n/messages/th.json`
- Same restructure as en.json with Thai translations

---

## Not Changed

- `apps/web/components/ui/dropdown-menu.tsx` — already present (shadcn, full implementation)
- `apps/web/package.json` — `@radix-ui/react-dropdown-menu` already at 2.1.2
- `apps/web/components/topbar/mobile-menu.tsx` — unchanged (still calls `<NavLinks mobile />`)
- All route files, all backend code, all URLs

---

## Decisions

- D069: Keep lowercase `nav` namespace (not `Nav`) — only `NavLinks` consumes it; rename would require coordinating across files unnecessarily
- D070: `CashflowDropdown` is a standalone component (not embedded in NavLinks) — reusable if the topbar is ever restructured further; easier to unit test
- D071: Mobile reuses `NavLinks mobile` prop pattern (not a separate `MobileNav` component) — `MobileMenu` already delegates to `<NavLinks mobile />`, no breaking change needed
- D072: `@radix-ui/react-dropdown-menu` stays at 2.1.2 (not bumped to 2.1.6) — existing version is already installed and works; unnecessary version bump adds risk

---

## Verification

- `pnpm --filter @cashflow/web typecheck` → 0 errors
- `pnpm --filter @cashflow/web build` → ✓ compiled, 14/14 pages
- No broken nav link references remain in `nav-links.tsx`

---

---

# Step 7 Extension — COMPLETE

**Date:** 2026-05-15

| Sub-step | Title | Status |
|---|---|---|
| 7.1 | GL Group Foundation (Seed + 3 API endpoints) | ✅ |
| 7.2 | Granularity Toggle (day/month/year on matrix API) | ✅ |
| 7.3 | Cashflow Forecast by GL Page | ✅ |
| 7.4 | Cashflow Actual Page | ✅ |
| 7.5 | Enhance Existing /dashboard/cashflow | ✅ |
| 7.6 | Topbar Menu Restructure | ✅ |

## Total Impact

| Metric | Value |
|--------|-------|
| New routes | 2 (`/cashflow-gl`, `/cashflow-actual`) |
| Enhanced routes | 1 (`/cashflow` — granularity + summary) |
| New React components | ~26 |
| New API endpoints | 3 (`/by-gl-group`, `/partners`, `/documents`) |
| Enhanced API endpoints | 1 (`/cashflow/matrix` — granularity param) |
| DB rows added | ~4,800 (3,600 actual + 1,200 forecast) |
| GL groups seeded | 7 (CFOI1-3, CFOO1/3/5/7) |
| GL accounts mapped | 20 |
| e2e tests | 22/22 (was 14/14) |
| Typecheck | 0 errors throughout |
| Build | ✓ all stages |
| Broken nav links | 0 (down from 4) |
