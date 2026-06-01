import { useQuery } from '@tanstack/react-query';
import { fetchBudgetVsActual } from '@/lib/api/endpoints';

export interface BudgetParams {
  year?: number;
  period?: string;
}

export function useBudgetVsActual(params?: BudgetParams) {
  return useQuery({
    queryKey: ['budget', 'vs-actual', params],
    queryFn: () => fetchBudgetVsActual(params),
  });
}
