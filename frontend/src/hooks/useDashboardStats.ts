import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api-client';

interface DashboardStats {
  tugasAktif: number;
  selesaiHariIni: number;
  totalTugas: number;
  menunggu: number;
}

export function useDashboardStats() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['dashboard', 'stats', profile?.id],
    queryFn: async ({ signal }): Promise<DashboardStats> => {
      const today = new Date().toISOString().split('T')[0];
      const res = await api<{
        total: number;
        menunggu: number;
        proses: number;
        selesai: number;
      }>(`/dashboard/stats?date=${encodeURIComponent(today)}`, { signal });

      return {
        tugasAktif: res.proses,
        selesaiHariIni: res.selesai,
        totalTugas: res.total,
        menunggu: res.menunggu,
      };
    },
  });
}
