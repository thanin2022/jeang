import { useQuery } from '@tanstack/react-query';
import { fetchArApAging } from '@/lib/api/endpoints';

export function useArAging() {
  return useQuery({
    queryKey: ['ar-ap', 'aging', 'ar'],
    queryFn: () => fetchArApAging('ar'),
  });
}

export function useApAging() {
  return useQuery({
    queryKey: ['ar-ap', 'aging', 'ap'],
    queryFn: () => fetchArApAging('ap'),
  });
}
