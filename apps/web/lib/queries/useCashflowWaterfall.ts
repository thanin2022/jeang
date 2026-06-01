import { useQuery } from '@tanstack/react-query';
import { fetchCashflowWaterfall } from '@/lib/api/endpoints';

export function useCashflowWaterfall(scenario?: string) {
  return useQuery({
    queryKey: ['cashflow', 'waterfall', scenario],
    queryFn: () => fetchCashflowWaterfall({ scenario }),
  });
}
