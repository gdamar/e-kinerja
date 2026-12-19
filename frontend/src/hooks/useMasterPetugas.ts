import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { MasterPetugas } from '@/types';

interface PetugasFilters {
  role?: string | null;
  statusAktif?: boolean | null;
}

export function useMasterPetugas(filters?: PetugasFilters) {
  return useQuery({
    queryKey: ['master_petugas', 'list', filters],
    queryFn: async ({ signal }): Promise<MasterPetugas[]> => {
      const params = new URLSearchParams();
      if (filters?.role) {
        params.set('role_id', filters.role);
      }
      if (filters?.statusAktif !== null && filters?.statusAktif !== undefined) {
        params.set('status_aktif', String(filters.statusAktif));
      }
      const qs = params.toString();
      const data = await api<MasterPetugas[]>(`/petugas${qs ? `?${qs}` : ''}`, {
        signal,
      });
      return data || [];
    },
  });
}

export function useMasterPetugasById(id: string) {
  return useQuery({
    queryKey: ['master_petugas', 'detail', id],
    queryFn: async ({ signal }): Promise<MasterPetugas | null> => {
      return api<MasterPetugas>(`/petugas/${encodeURIComponent(id)}`, { signal });
    },
    enabled: !!id,
  });
}
