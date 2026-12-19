import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { PenilaianBanding, StatusBanding } from '@/types';

export function usePenilaianBandingList(status?: StatusBanding) {
  return useQuery({
    queryKey: ['penilaian-banding', 'list', status],
    queryFn: async ({ signal }): Promise<PenilaianBanding[]> => {
      const qs = status ? `?status=${encodeURIComponent(status)}` : '';
      const data = await api<PenilaianBanding[]>(`/banding${qs}`, { signal });
      return data || [];
    },
  });
}

export function usePenilaianBandingByPenilaian(idPenilaian: string) {
  return useQuery({
    queryKey: ['penilaian-banding', 'by-penilaian', idPenilaian],
    queryFn: async ({ signal }): Promise<PenilaianBanding[]> => {
      if (!idPenilaian) return [];
      const data = await api<PenilaianBanding[]>(
        `/penilaian/${encodeURIComponent(idPenilaian)}/banding`,
        { signal },
      );
      return data || [];
    },
    enabled: !!idPenilaian,
  });
}

export function useCreatePenilaianBanding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      idPenilaian,
      catatanPetugas,
    }: {
      idPenilaian: string;
      catatanPetugas: string;
      lampiran?: File | null;
    }) => {
      return api<PenilaianBanding>(
        `/penilaian/${encodeURIComponent(idPenilaian)}/banding`,
        {
          method: 'POST',
          body: {
            catatan_petugas: catatanPetugas,
            lampiran_url: null,
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['penilaian-banding'] });
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
    },
  });
}

export function useApprovePenilaianBanding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      idBanding,
      catatanOperator,
      skorDisplinKehadiran,
      skorDisiplin,
      skorTanggungJawab,
      skorKepatuhan,
    }: {
      idBanding: string;
      idPenilaian?: string;
      catatanOperator: string;
      skorDisplinKehadiran?: number;
      skorDisiplin?: number;
      skorTanggungJawab: number;
      skorKepatuhan: number;
    }) => {
      return api(`/banding/${encodeURIComponent(idBanding)}/approve`, {
        method: 'POST',
        body: {
          catatan_operator: catatanOperator,
          skor_displin_kehadiran: skorDisplinKehadiran ?? skorDisiplin ?? 0,
          skor_tanggung_jawab: skorTanggungJawab,
          skor_kepatuhan: skorKepatuhan,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['penilaian-banding'] });
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
    },
  });
}

export function useRejectPenilaianBanding() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      idBanding,
      catatanOperator,
    }: {
      idBanding: string;
      catatanOperator: string;
    }) => {
      return api(`/banding/${encodeURIComponent(idBanding)}/reject`, {
        method: 'POST',
        body: {
          catatan_operator: catatanOperator,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['penilaian-banding'] });
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
    },
  });
}
