import { useQuery } from '@tanstack/react-query';
import { fetchCcc } from '@/lib/api/endpoints';

export function useCcc() {
  return useQuery({
    queryKey: ['ar-ap', 'ccc'],
    queryFn: () => fetchCcc(),
  });
}
