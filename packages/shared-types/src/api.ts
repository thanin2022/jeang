// =====================================
// Envelope ที่ใช้กับทุก endpoint
// =====================================
export type ApiMeta = {
  generated_at: string;
  company_code: string;
  currency: string;
  scenario?: string;
  period?: { from: string; to: string };
};

export type ApiResponse<T> = {
  data: T;
  meta?: ApiMeta;
};

// =====================================
// Module: KPI Strip
// =====================================
export type KpiMoneyValue = { value: number; currency: string };

export type KpiStrip = {
  opening_balance: KpiMoneyValue;
  total_inflow_12m: KpiMoneyValue;
  total_outflow_12m: KpiMoneyValue;
  closing_balance: KpiMoneyValue;
  min_balance_12m: KpiMoneyValue & { occurs_at: string };
};

// =====================================
// Module: Cashflow
// =====================================
export type Granularity = 'day' | 'month' | 'year';

export type CashflowPeriodValue = { period: string; amount: number; currency: string };
export type CashflowPeriodNet = { period: string; net: number };

export type CashflowRow = {
  cf_category: string;
  values: CashflowPeriodValue[];
  total: number;
};

export type CashflowGroup = {
  cf_group: string;
  rows: CashflowRow[];
  subtotal_by_period: Array<{ period: string; amount: number }>;
};

export type CashflowMatrix = {
  scenario: string;
  granularity: Granularity;   // 'day' | 'month' | 'year' (default: 'month')
  periods: string[];
  groups: CashflowGroup[];
  totals_by_period: CashflowPeriodNet[];
};

export type WaterfallStep = {
  order: number;
  label: string;
  value: number;
  type: 'START' | 'INFLOW' | 'OUTFLOW' | 'END';
};

export type Waterfall = {
  scenario: string;
  steps: WaterfallStep[];
};

// =====================================
// Module: AR/AP Aging
// =====================================
export type AgingBucket = {
  bucket: 'current' | '1_30' | '31_60' | '61_90' | 'over_90';
  bucket_label: string;
  count: number;
  amount: number;
  currency: string;
};

export type AgingTopPartner = {
  partner_no: string;
  partner_name: string;
  open_amount: number;
  overdue_amount: number;
  oldest_due_date: string;
};

export type AgingResponse = {
  type: 'ar' | 'ap';
  as_of_date: string;
  total_amount: number;
  total_count: number;
  buckets: AgingBucket[];
  top_partners: AgingTopPartner[];
};

export type CccMetrics = {
  as_of_date: string;
  dso: number;
  dpo: number;
  dio: number;
  ccc: number;
};

// =====================================
// Module: Budget vs Actual
// =====================================
export type BudgetRow = {
  cost_element: string;
  cost_element_desc: string;
  budget_amount: number;
  actual_amount: number;
  variance_amount: number;
  variance_pct: number;
  status: 'under' | 'near' | 'over';
};

export type BudgetTotals = {
  budget: number;
  actual: number;
  variance: number;
  variance_pct: number;
};

export type BudgetVsActual = {
  fiscal_year: number;
  period_label: string;
  rows: BudgetRow[];
  totals: BudgetTotals;
};

// =====================================
// Module: Forecast
// =====================================
export type ForecastPipelineRow = {
  forecast_date: string;
  source: 'OPEN_AR' | 'OPEN_AP' | 'SO_SCHEDULE' | 'PO_SCHEDULE';
  direction: 'INFLOW' | 'OUTFLOW';
  partner_no: string | null;
  partner_name: string | null;
  document_no: string;
  amount: number;
  currency: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
};

export type ForecastSummaryBySource = {
  source: string;
  direction: string;
  count: number;
  total_amount: number;
};

export type ForecastPipeline = {
  scenario: string;
  date_range: { from: string; to: string };
  rows: ForecastPipelineRow[];
  summary_by_source: ForecastSummaryBySource[];
};

export type ForecastScenario = {
  code: string;
  name: string;
  description: string | null;
  adjustment_factor: number;
  is_default: boolean;
};

export type ScenarioList = {
  scenarios: ForecastScenario[];
};

// =====================================
// Module: FX Rates
// =====================================
export type FxRateItem = {
  from_currency: string;
  to_currency: string;
  rate_type: string;
  rate: number;
  valid_from: string;
};

export type FxRates = {
  as_of_date: string;
  base_currency: 'THB';
  rates: FxRateItem[];
};

// =====================================
// Module: Cashflow — GL Group (Step 7.1)
// =====================================
export type GlGroupPeriodAmount = {
  period: string;
  amount: number;
};

export type GlGroupRow = {
  cf_group: string;
  cf_group_name_en: string;
  cf_group_name_th: string;
  direction: 'INFLOW' | 'OUTFLOW';
  color_hex: string;
  amounts_by_period: GlGroupPeriodAmount[];
  total: number;
  gl_account_count: number;
};

export type ByGlGroupResponse = {
  type: 'actual' | 'forecast';
  scenario: string;
  granularity: Granularity;
  periods: string[];
  groups: GlGroupRow[];
};

export type PartnerItem = {
  partner_no: string;
  partner_name: string;
  direction: 'INFLOW' | 'OUTFLOW';
  transaction_count: number;
  total_amount: number;
  cf_groups: string[];
  amounts_by_period: GlGroupPeriodAmount[];  // per-period breakdown
};

export type PartnersResponse = {
  type: 'actual' | 'forecast';
  from: string;
  to: string;
  partners: PartnerItem[];
};

export type DocumentItem = {
  source_doc_no: string;
  cashflow_date: string;
  gl_account: string;
  cf_group: string;
  cf_category: string;
  direction: 'INFLOW' | 'OUTFLOW';
  partner_name: string;
  amount_local: number;
};

export type DocumentsResponse = {
  from: string;
  to: string;
  total_count: number;
  documents: DocumentItem[];
};


// Module: Configure — Partner Payment Config (Step 8)
// ===================================================
export type TradeType = 'domestic' | 'fob' | 'cif' | 'lc' | 'tt';

export type PartnerPaymentConfig = {
  partner_no: string;
  partner_type: 'C' | 'V';
  partner_name: string;
  billing_day: number;         // 0 = EOM, 1-31 = specific day
  payment_term_days: number;   // Net N days
  trade_type: TradeType;
  transit_days: number;
  down_payment_pct: number;    // % for LC/TT
  usance_days: number;         // for LC
  round_to_eom: boolean;
  incoterm: string | null;
  currency: string;
  notes: string | null;
  updated_at: string | null;
};

export type PartnerPaymentConfigListResponse = {
  total: number;
  configs: PartnerPaymentConfig[];
};

export type UpdatePartnerPaymentConfigDto = Partial<Omit<PartnerPaymentConfig, 'partner_no' | 'partner_type' | 'updated_at'>>;

// Module: Overrides — Manual cashflow override (Step 8)
// =====================================================
export type OverrideType = 'date' | 'amount' | 'both' | 'cancel';

export type CashflowOverride = {
  override_id: number;
  source_cf_id: number | null;
  source_doc_no: string | null;
  partner_no: string | null;
  partner_name: string | null;
  cf_group: string | null;
  cf_category: string | null;
  scenario_code: string;
  override_type: OverrideType;
  original_date: string | null;
  new_date: string | null;
  original_amount: number | null;
  new_amount: number | null;
  reason: string;
  created_by: string;
  created_at: string;
  is_active: boolean;
};

export type CreateOverrideDto = {
  source_cf_id?: number;
  source_doc_no?: string;
  partner_no?: string;
  partner_name?: string;
  cf_group?: string;
  cf_category?: string;
  scenario_code?: string;
  override_type: OverrideType;
  original_date?: string;
  new_date?: string;
  original_amount?: number;
  new_amount?: number;
  reason: string;
  created_by?: string;
};
