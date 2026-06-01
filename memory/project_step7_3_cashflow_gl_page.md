# Step 7.3 — Cashflow GL Page

**Date:** 2026-05-15  
**Status:** Complete — typecheck 0 errors, build ✓, route live

---

## Route

`/dashboard/cashflow-gl` → `apps/web/app/[locale]/dashboard/cashflow-gl/page.tsx`

- Server component with `export const dynamic = 'force-dynamic'`
- Wraps `<CashflowGlPage />` in `<Suspense>` + `<ScenarioProvider>`

---

## Components (11 files in `components/dashboard/cashflow-gl/`)

| File | Role |
|------|------|
| `gl-matrix.types.ts` | Types + `computeSummary()` utility |
| `gl-matrix-cell.tsx` | Numeric cell, level 1/2/3 sizing |
| `gl-group-row.tsx` | Level-1 group row, expand/collapse |
| `gl-item-row.tsx` | Level-2 prepared (not wired) |
| `gl-partner-row.tsx` | Level-2 partner rows, lazy via `useCashflowPartners` |
| `gl-summary-rows.tsx` | 5 summary rows (In/Out/Opening/Net/Closing) |
| `period-picker.tsx` | Day (YYYY-MM) or Year picker |
| `gl-filters-bar.tsx` | Granularity + period + scenario bar |
| `document-popup.tsx` | Modal: ESC/focus trap, docs via `useCashflowDocuments` |
| `gl-matrix-skeleton.tsx` | 19-row loading skeleton |
| `gl-matrix-table.tsx` | Main table: sticky col, Fragment-keyed rows, summary footer |
| `cashflow-gl-page.tsx` | Client shell: URL state, date range, expansion state |

---

## Key Patterns

- **URL state:** `?gran=month&ym=2026-05&y=2026` via `router.replace` (shallow)
- **Date ranges:** day→`rangeFromYearMonth(ym)`, year→`rangeFromYear(y)`, month→full current year
- **Expansion:** `Record<string, boolean>` in local state; partners lazy-load on expand
- **Summary:** computed client-side from `groups[].amounts_by_period`; opening balance starts at 0
- **Document popup:** loads 100 docs for whole GL group; client-side filter by `partner_name`

---

## API Adaptations

- `ByGlGroupResponse.groups[].items` — not in actual API; omitted
- `ByGlGroupResponse.summary` — not in actual API; computed client-side
- `/documents` has no partner filter — filter client-side by `partner_name`

---

## NavLinks

`cashflowGl` added between `cashflow` and `arAp` entries; icon `Layers`.

---

## Decisions

- D057: 2-level table (Group → Partners)
- D058: URL search params for filter state
- D059: `computeSummary()` client-side, opening balance = 0
- D060: DocumentPopup filters docs client-side
