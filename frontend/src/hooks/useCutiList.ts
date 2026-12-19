import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api-client';
import type { Cuti } from '@/types';

export function useCutiList(status?: string) {
  const { profile } = useAuth();
  const roleName = profile?.role?.nama_role?.toLowerCase();

  return useQuery({
    queryKey: ['cuti', 'list', status, roleName],
    queryFn: async ({ signal }): Promise<Cuti[]> => {
      const qs = status ? `?status=${encodeURIComponent(status)}` : '';
      const data = await api<Cuti[]>(`/cuti${qs}`, { signal });
      return data || [];
    },
  });
}
