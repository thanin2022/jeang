'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchCashflowPartners } from '@/lib/api/endpoints';
import type { Granularity } from '@cashflow/shared-types';

export interface CashflowPartnersParams {
  type: 'actual' | 'forecast';
  gl_group?: string | null;
  cf_category?: string | null;  // Activity-group drilldown
  cf_group?: string | null;     // OPERATING | INVESTING | FINANCING
  granularity?: Granularity;
  from?: string;
  to?: string;
  scenario?: string;
  limit?: number;
}

export function useCashflowPartners(params: CashflowPartnersParams) {
  const enabled = !!params.gl_group || !!params.cf_category;
  return useQuery({
    queryKey: ['cashflow', 'partners', params],
    queryFn: () =>
      fetchCashflowPartners({
        ...params,
        gl_group:    params.gl_group    ?? undefined,
        cf_category: params.cf_category ?? undefined,
        cf_group:    params.cf_group    ?? undefined,
      }),
    enabled,
  });
}
