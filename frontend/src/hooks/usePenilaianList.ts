import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api-client';
import type { Penilaian } from '@/types';

interface PenilaianFilters {
  bulan?: number | null;
  tahun?: number | null;
  idPetugas?: string | null;
  minSkor?: number | null;
  maxSkor?: number | null;
}

export function usePenilaianList(filters?: PenilaianFilters) {
  const { profile } = useAuth();
  const roleName = profile?.role?.nama_role?.toLowerCase();

  return useQuery({
    queryKey: ['penilaian', 'list', filters, roleName],
    queryFn: async ({ signal }): Promise<Penilaian[]> => {
      const data = await api<Penilaian[]>('/penilaian', { signal });
      let list = data || [];

      if (filters?.bulan) {
        list = list.filter((p) => p.periode_bulan === filters.bulan);
      }
      if (filters?.tahun) {
        list = list.filter((p) => p.periode_tahun === filters.tahun);
      }
      if (filters?.idPetugas) {
        list = list.filter((p) => p.id_petugas === filters.idPetugas);
      }
      if (filters?.minSkor !== null && filters?.minSkor !== undefined) {
        list = list.filter((p) => (p.total_nilai ?? 0) >= filters.minSkor!);
      }
      if (filters?.maxSkor !== null && filters?.maxSkor !== undefined) {
        list = list.filter((p) => (p.total_nilai ?? 0) <= filters.maxSkor!);
      }

      return list;
    },
    retry: 1,
  });
}
