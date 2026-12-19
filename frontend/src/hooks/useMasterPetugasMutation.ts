import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { MasterPetugas } from '@/types';

interface PetugasPayload {
  nik: string;
  nama_phl: string;
  jenis_kelamin: 'L' | 'P';
  alamat?: string;
  no_telp?: string;
  email: string;
  role_id: number;
  status_aktif: boolean;
}

export function useCreatePetugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: PetugasPayload) => {
      return api<MasterPetugas>('/petugas', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
    },
  });
}

export function useUpdatePetugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<PetugasPayload>;
    }) => {
      return api<MasterPetugas>(`/petugas/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
    },
  });
}

export function useDeletePetugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api(`/petugas/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        responseType: 'void',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
      queryClient.invalidateQueries({ queryKey: ['petugas'] });
      queryClient.invalidateQueries({ queryKey: ['akun'] });
    },
  });
}
