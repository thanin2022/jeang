import { useQuery } from '@tanstack/react-query';
import { fetchKpiStrip } from '@/lib/api/endpoints';

export const KPI_STRIP_KEY = ['kpi', 'strip'] as const;

export function useKpiStrip() {
  return useQuery({
    queryKey: KPI_STRIP_KEY,
    queryFn: () => fetchKpiStrip(),
  });
}
