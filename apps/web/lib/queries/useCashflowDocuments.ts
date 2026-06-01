'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchCashflowDocuments } from '@/lib/api/endpoints';

export interface CashflowDocumentsParams {
  gl_group?: string | null;
  gl_account?: string | null;
  partner_no?: string | null;
  cf_category?: string | null;
  cf_group?: string | null;   // OPERATING | INVESTING | FINANCING (matrix drilldown)
  type?: 'actual' | 'forecast';
  scenario?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export function useCashflowDocuments(params: CashflowDocumentsParams) {
  const enabled = !!params.gl_group || !!params.gl_account || !!params.cf_category || !!params.partner_no;
  return useQuery({
    queryKey: ['cashflow', 'documents', params],
    queryFn: () =>
      fetchCashflowDocuments({
        gl_group: params.gl_group ?? undefined,
        gl_account: params.gl_account ?? undefined,
        partner_no: params.partner_no ?? undefined,
        cf_category: params.cf_category ?? undefined,
        cf_group: params.cf_group ?? undefined,
        type: params.type,
        scenario: params.scenario,
        from: params.from,
        to: params.to,
        limit: params.limit ?? 200,
      }),
    enabled,  // lazy — only fires when a filter is set
  });
}
