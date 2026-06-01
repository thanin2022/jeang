import { useQuery } from '@tanstack/react-query';
import { fetchForecastPipeline, fetchForecastScenarios } from '@/lib/api/endpoints';

export interface ForecastPipelineParams {
  from?: string;
  to?: string;
  scenario?: string;
}

export function useForecastPipeline(params?: ForecastPipelineParams) {
  return useQuery({
    queryKey: ['forecast', 'pipeline', params],
    queryFn: () => fetchForecastPipeline(params),
  });
}

export function useForecastScenarios() {
  return useQuery({
    queryKey: ['forecast', 'scenarios'],
    queryFn: () => fetchForecastScenarios(),
    staleTime: 5 * 60 * 1000, // scenarios rarely change
  });
}
