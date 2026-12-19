import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { MasterPetugas } from '@/types';

export function usePetugasList() {
  return useQuery({
    queryKey: ['petugas', 'list'],
    queryFn: async ({ signal }): Promise<MasterPetugas[]> => {
      const data = await api<MasterPetugas[]>(
        '/petugas?role_id=1&status_aktif=true',
        { signal },
      );
      return data || [];
    },
  });
}
