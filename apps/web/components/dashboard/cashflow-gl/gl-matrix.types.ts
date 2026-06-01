import type { Granularity, GlGroupRow } from '@cashflow/shared-types';

// Selection state for document popup
export type SelectedPartner = {
  partner_no: string;
  partner_name: string;
  gl_group: string;  // used to load documents from API (GL mode)
  period?: string | null;  // specific period for cell-level popup (null = full range)
  // Activity-Group matrix mode — alternative filters used instead of gl_group+partner_no
  cf_category?: string | null;
  cf_group?: string | null;  // OPERATING | INVESTING | FINANCING
};

// Tree expansion state
export type ExpansionState = {
  groups: Record<string, boolean>;  // "CFOI1" → true (expanded)
};

// Computed summary (derived client-side from groups data)
export type GlSummaryData = {
  inflowByPeriod: Record<string, number>;
  outflowByPeriod: Record<string, number>;
  netByPeriod: Record<string, number>;
  grandTotalInflow: number;
  grandTotalOutflow: number;
  grandNet: number;
};

export function computeSummary(groups: GlGroupRow[], periods: string[]): GlSummaryData {
  const inflowByPeriod: Record<string, number> = {};
  const outflowByPeriod: Record<string, number> = {};
  const netByPeriod: Record<string, number> = {};
  let grandTotalInflow = 0;
  let grandTotalOutflow = 0;

  for (const g of groups) {
    const isInflow = g.direction === 'INFLOW';
    for (const ap of g.amounts_by_period) {
      if (isInflow) {
        inflowByPeriod[ap.period] = (inflowByPeriod[ap.period] ?? 0) + ap.amount;
      } else {
        outflowByPeriod[ap.period] = (outflowByPeriod[ap.period] ?? 0) + ap.amount;
      }
    }
    if (isInflow) grandTotalInflow += g.total;
    else grandTotalOutflow += g.total;
  }

  for (const p of periods) {
    netByPeriod[p] = (inflowByPeriod[p] ?? 0) - (outflowByPeriod[p] ?? 0);
  }

  return {
    inflowByPeriod,
    outflowByPeriod,
    netByPeriod,
    grandTotalInflow,
    grandTotalOutflow,
    grandNet: grandTotalInflow - grandTotalOutflow,
  };
}

export type { Granularity };
