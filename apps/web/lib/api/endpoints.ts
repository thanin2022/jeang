import type {
  KpiStrip,
  CashflowMatrix,
  Waterfall,
  AgingResponse,
  CccMetrics,
  BudgetVsActual,
  ForecastPipeline,
  ScenarioList,
  FxRates,
  ByGlGroupResponse,
  PartnersResponse,
  DocumentsResponse,
  Granularity,
  PartnerPaymentConfig,
  PartnerPaymentConfigListResponse,
  CashflowOverride,
  CreateOverrideDto,
} from '@cashflow/shared-types';
import { apiFetch } from './client';

// KPI
export const fetchKpiStrip = () =>
  apiFetch<KpiStrip>('/kpi/strip');

// Cashflow
export const fetchCashflowMatrix = (params?: { from?: string; to?: string; scenario?: string; granularity?: string }) =>
  apiFetch<CashflowMatrix>('/cashflow/matrix', params);

export const fetchCashflowWaterfall = (params?: { scenario?: string }) =>
  apiFetch<Waterfall>('/cashflow/waterfall', params);

// AR/AP
export const fetchArApAging = (type: 'ar' | 'ap') =>
  apiFetch<AgingResponse>('/ar-ap/aging', { type });

export const fetchCcc = () =>
  apiFetch<CccMetrics>('/ar-ap/ccc');

// Budget
export const fetchBudgetVsActual = (params?: { year?: number; period?: string }) =>
  apiFetch<BudgetVsActual>('/budget/vs-actual', params);

// Forecast
export const fetchForecastPipeline = (params?: { from?: string; to?: string; scenario?: string }) =>
  apiFetch<ForecastPipeline>('/forecast/pipeline', params);

export const fetchForecastScenarios = () =>
  apiFetch<ScenarioList>('/forecast/scenarios');

// FX
export const fetchFxLatest = () =>
  apiFetch<FxRates>('/fx/latest');

export const fetchFxRates = (date: string) =>
  apiFetch<FxRates>('/fx/rates', { date });

// GL Group endpoints (Step 7.1 / 7.3)
export const fetchCashflowByGlGroup = (params: {
  type: 'actual' | 'forecast';
  granularity?: Granularity;
  from?: string;
  to?: string;
  scenario?: string;
}) =>
  apiFetch<ByGlGroupResponse>('/cashflow/by-gl-group', params as Record<string, string | undefined>);

export const fetchCashflowPartners = (params: {
  type: 'actual' | 'forecast';
  gl_group?: string;
  cf_category?: string;  // Activity-group drilldown
  cf_group?: string;     // OPERATING | INVESTING | FINANCING
  granularity?: Granularity;
  from?: string;
  to?: string;
  scenario?: string;
  limit?: number;
}) =>
  apiFetch<PartnersResponse>('/cashflow/partners', params as Record<string, string | number | undefined>);

export const fetchCashflowDocuments = (params: {
  gl_group?: string;
  gl_account?: string;
  partner_no?: string;
  cf_category?: string;
  cf_group?: string;   // OPERATING | INVESTING | FINANCING (matrix drilldown)
  type?: 'actual' | 'forecast';
  scenario?: string;
  from?: string;
  to?: string;
  limit?: number;
}) =>
  apiFetch<DocumentsResponse>('/cashflow/documents', params as Record<string, string | number | undefined>);

// Configure — Partner Payment Config (Step 8)
export const fetchPartnerConfigs = (type?: 'C' | 'V') =>
  apiFetch<PartnerPaymentConfigListResponse>('/configure/partner-config', type ? { type } : undefined);

export const fetchPartnerConfig = (partnerNo: string) =>
  apiFetch<PartnerPaymentConfig>(`/configure/partner-config/${partnerNo}`);

export const updatePartnerConfig = (partnerNo: string, dto: Partial<PartnerPaymentConfig>) =>
  apiFetch<PartnerPaymentConfig>(`/configure/partner-config/${partnerNo}`, undefined, {
    method: 'PUT',
    body: JSON.stringify(dto),
  });

// Configure — Overrides (Step 8)
export const fetchOverrides = (params?: { partner_no?: string; scenario_code?: string }) =>
  apiFetch<{ total: number; overrides: CashflowOverride[] }>('/configure/overrides', params);

export const createOverride = (dto: CreateOverrideDto) =>
  apiFetch<CashflowOverride>('/configure/overrides', undefined, {
    method: 'POST',
    body: JSON.stringify(dto),
  });

export const deleteOverride = (overrideId: number) =>
  apiFetch<{ deleted: boolean }>(`/configure/overrides/${overrideId}`, undefined, {
    method: 'DELETE',
  });
