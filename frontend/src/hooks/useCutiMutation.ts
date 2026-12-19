import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { CutiFormData } from '@/types';

export function useCreateCuti() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      data,
    }: {
      data: CutiFormData;
      userId?: string;
    }) => {
      return api('/cuti', {
        method: 'POST',
        body: {
          jenis_cuti: data.jenis_cuti,
          tgl_mulai: data.tgl_mulai,
          tgl_selesai: data.tgl_selesai,
          alasan: data.alasan,
          lampiran_url: null,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cuti'] });
      queryClient.invalidateQueries({ queryKey: ['cuti', 'kuota'] });
    },
  });
}

export function useApproveCuti() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      cutiId,
      status,
      catatanOperator,
    }: {
      cutiId: string;
      operatorId?: string;
      status: 'Disetujui' | 'Tidak Disetujui';
      catatanOperator?: string;
    }) => {
      return api(`/cuti/${encodeURIComponent(cutiId)}/decision`, {
        method: 'PATCH',
        body: {
          status_approval: status,
          catatan_operator: catatanOperator?.trim() || null,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cuti'] });
      queryClient.invalidateQueries({ queryKey: ['cuti', 'kuota'] });
    },
  });
}
