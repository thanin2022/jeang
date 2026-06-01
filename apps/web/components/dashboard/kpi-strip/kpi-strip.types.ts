// Type mirror สำหรับ KPI Strip — ใช้ภายใน component เพื่อ type-narrow
// ตรงกับ KpiStrip ใน @cashflow/shared-types/src/api.ts
export type KpiCardKey =
  | 'opening_balance'
  | 'total_inflow_12m'
  | 'total_outflow_12m'
  | 'closing_balance'
  | 'min_balance_12m';
