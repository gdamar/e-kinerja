import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Cuti } from '@/types';

export function useCutiDetail(cutiId: string) {
  return useQuery({
    queryKey: ['cuti', 'detail', cutiId],
    queryFn: async ({ signal }): Promise<Cuti> => {
      return api<Cuti>(`/cuti/${encodeURIComponent(cutiId)}`, { signal });
    },
    enabled: !!cutiId,
  });
}
