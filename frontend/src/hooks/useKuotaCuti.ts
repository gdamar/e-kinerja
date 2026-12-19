import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api-client';

interface KuotaInfo {
  used: number;
  remaining: number;
  total: number;
}

export function useKuotaCuti() {
  const { profile } = useAuth();

  return useQuery({
    queryKey: ['cuti', 'kuota', profile?.id],
    queryFn: async ({ signal }): Promise<KuotaInfo> => {
      const currentYear = new Date().getFullYear();
      const res = await api<{ used: number; remaining: number; total: number }>(
        `/cuti/quota?year=${currentYear}`,
        { signal },
      );
      return {
        used: res.used,
        remaining: res.remaining,
        total: res.total,
      };
    },
    enabled: !!profile?.id,
  });
}
