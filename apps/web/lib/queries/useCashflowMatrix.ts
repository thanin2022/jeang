import { useQuery } from '@tanstack/react-query';
import { fetchCashflowMatrix } from '@/lib/api/endpoints';
import type { Granularity } from '@cashflow/shared-types';

export interface CashflowMatrixParams {
  from?: string;
  to?: string;
  scenario?: string;
  granularity?: Granularity;
}

export function useCashflowMatrix(params?: CashflowMatrixParams) {
  return useQuery({
    queryKey: ['cashflow', 'matrix', params],
    queryFn: () => fetchCashflowMatrix(params),
  });
}
