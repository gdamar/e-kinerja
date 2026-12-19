import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { PenilaianFormData } from '@/types';

export function useCreatePenilaian() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      data,
    }: {
      data: PenilaianFormData;
      operatorId?: string;
    }) => {
      return api('/penilaian', {
        method: 'POST',
        body: {
          id_petugas: data.id_petugas,
          periode_bulan: data.periode_bulan,
          periode_tahun: data.periode_tahun,
          skor_displin_kehadiran: data.skor_displin_kehadiran,
          skor_tanggung_jawab: data.skor_tanggung_jawab,
          skor_kepatuhan: data.skor_kepatuhan,
          catatan: data.catatan || '',
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
    },
  });
}

export function useUpdatePenilaian() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<PenilaianFormData>;
    }) => {
      return api(`/penilaian/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: {
          skor_displin_kehadiran: data.skor_displin_kehadiran,
          skor_tanggung_jawab: data.skor_tanggung_jawab,
          skor_kepatuhan: data.skor_kepatuhan,
          catatan: data.catatan,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
    },
  });
}
