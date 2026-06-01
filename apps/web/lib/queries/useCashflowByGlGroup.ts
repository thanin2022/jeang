'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchCashflowByGlGroup } from '@/lib/api/endpoints';
import type { Granularity } from '@cashflow/shared-types';

export interface CashflowByGlGroupParams {
  type: 'actual' | 'forecast';
  granularity?: Granularity;
  from?: string;
  to?: string;
  scenario?: string;
}

export function useCashflowByGlGroup(params: CashflowByGlGroupParams) {
  return useQuery({
    queryKey: ['cashflow', 'by-gl-group', params],
    queryFn: () => fetchCashflowByGlGroup(params),
  });
}
