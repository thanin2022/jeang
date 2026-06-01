# Step 8 — Configure, Seed Expansion, Calculation Display, Manual Override

## Summary
Implements payment term configuration, expanded seed data, calculation display in popups, and manual override for forecast rows.

## What Was Done

### 1. DB Schema (packages/database/prisma/schema.prisma)
Added 2 new tables via `db:push --accept-data-loss`:

**`cfg_partner_payment_config`** (mapped from `CfgPartnerPaymentConfig`):
- PK: `partner_no` (VARCHAR 10)
- `partner_type`: 'C' or 'V'
- `billing_day`: 0 = EOM, 1-31 = specific day
- `payment_term_days`: Net N days
- `trade_type`: domestic | fob | cif | lc | tt
- `transit_days`: international shipping days
- `down_payment_pct`: % down for LC/TT
- `usance_days`: LC usance period
- `round_to_eom`: boolean
- `incoterm`: FOB | CIF | CFR | EXW etc.
- `currency`, `notes`, `created_by`, `updated_by`, timestamps

**`cfg_cashflow_override`** (mapped from `CfgCashflowOverride`):
- PK: `override_id` (bigint autoincrement)
- `source_cf_id`: FK to cf_cashflow_forecast.cf_id
- `override_type`: date | amount | both | cancel
- `original_date`, `new_date`, `original_amount`, `new_amount`
- `reason` (required text)
- `is_active` boolean (soft delete)

### 2. Seed Data (scripts/seed-step8.ts)
- `pnpm seed:step8` command added
- Fills `cfg_partner_payment_config` with 16 partners (8 customers + 8 vendors)
- Extends `cf_cashflow_actual` for missing months up to Dec 2026 (Jan 2025–Dec 2026 now fully covered)
- Extends `cf_cashflow_forecast` May 2026–Apr 2027 for all 3 scenarios
- Result: ~5,390 actual rows, ~2,651 forecast rows

### 3. API Module (`apps/api/src/modules/configure/`)
- `configure.module.ts` + `configure.service.ts` + `configure.controller.ts`
- Registered in `app.module.ts`
- Endpoints:
  - `GET /api/v1/configure/partner-config?type=C|V` — list all
  - `GET /api/v1/configure/partner-config/:partnerNo` — get one
  - `PUT /api/v1/configure/partner-config/:partnerNo` — upsert
  - `GET /api/v1/configure/overrides?partner_no=&scenario_code=` — list overrides
  - `POST /api/v1/configure/overrides` — create override (also updates is_overridden on forecast row)
  - `DELETE /api/v1/configure/overrides/:id` — soft-delete (is_active = false)

### 4. Frontend Configure Page (`/dashboard/configure`)
- Route: `apps/web/app/[locale]/dashboard/configure/page.tsx`
- Component: `apps/web/components/dashboard/configure/configure-page.tsx`
- Table: `apps/web/components/dashboard/configure/partner-config-table.tsx`
- Inline edit mode per row (click ✏️ → edit all fields → click ✓ to save)
- i18n: `Configure.*` namespace in both en.json and th.json
- Nav: `Configure` link in topbar desktop nav + mobile section (Settings2 icon)

### 5. Queries (`apps/web/lib/queries/usePartnerConfigs.ts`)
- `usePartnerConfigs(type?)` — list
- `usePartnerConfig(partnerNo)` — single
- `useUpdatePartnerConfig()` — mutation
- `useCreateOverride()` — mutation (invalidates documents + overrides)
- `useDeleteOverride()` — mutation

### 6. Document Popup Enhancements
- Added tab bar: "Documents" | "Calculation" tabs
- **Documents tab**: same as before + ✏️ override button on each forecast row (hover to reveal)
  - Clicking ✏️ expands inline `OverrideForm` below the row
- **Calculation tab** (`CalcTab`): 
  - Fetches `partner_payment_config` for the selected partner
  - Shows config summary (billing day, net days, trade type, etc.)
  - Visual step-by-step diagram with icons (📄→🗓→📅→✅)
  - International trade type explainer block (amber callout)
- `OverrideForm` component (`override-form.tsx`): type picker, date/amount fields, reason field, save/cancel

### 7. New UI Components
- `apps/web/components/ui/input.tsx` — standard shadcn-style Input component (forwardRef)

## Types Added to shared-types
- `TradeType`, `PartnerPaymentConfig`, `PartnerPaymentConfigListResponse`, `UpdatePartnerPaymentConfigDto`
- `OverrideType`, `CashflowOverride`, `CreateOverrideDto`

## Decision Log
- D081: Used `db:push --accept-data-loss` (no formal migration), drop `refreshed_at` on waterfall table was allowed
- D082: Override is soft-deleted (is_active = false), not physically deleted
- D083: Forecast override button only shown on `type === 'forecast'` popup rows
- D084: Calculation tab shows formula explanation based on partner config, not actual per-row computation (original doc date not stored in forecast)
- D085: Tab resets to 'docs' when popup re-opens for different selection
