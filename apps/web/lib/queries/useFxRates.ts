import { useQuery } from '@tanstack/react-query';
import { fetchFxLatest, fetchFxRates } from '@/lib/api/endpoints';

export function useFxLatest() {
  return useQuery({
    queryKey: ['fx', 'latest'],
    queryFn: () => fetchFxLatest(),
    staleTime: 10 * 60 * 1000, // FX rates — 10 min
  });
}

export function useFxRates(date: string) {
  return useQuery({
    queryKey: ['fx', 'rates', date],
    queryFn: () => fetchFxRates(date),
    enabled: !!date,
  });
}
