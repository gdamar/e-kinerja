import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { TugasHeader } from '@/types';

export function useTugasWithPetugas(tugasId: string) {
  return useQuery({
    queryKey: ['tugas', 'with-petugas', tugasId],
    queryFn: async ({ signal }): Promise<TugasHeader & { junctionPetugas: string[] }> => {
      const detail = await api<TugasHeader & { assignments?: Array<{ id_petugas: string }> }>(
        `/tugas/${encodeURIComponent(tugasId)}`,
        { signal },
      );

      const assignmentIds = detail.assignments?.map((a) => a.id_petugas) ?? [];
      const allPetugasIds = Array.from(new Set([detail.id_petugas, ...assignmentIds]));

      return { ...detail, junctionPetugas: allPetugasIds };
    },
    enabled: !!tugasId,
  });
}
