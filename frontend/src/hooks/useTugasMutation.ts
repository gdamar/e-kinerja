import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { TugasFormData, TugasLogFormData } from '@/types';

type TugasMutationPayload = Omit<TugasFormData, 'id_petugas'> & {
  id_petugas: string | string[];
  kode?: string | null;
  sumber_informasi?: string | null;
  kondisi_lapangan_url?: string | null;
  kondisi_lapangan_file?: File | null;
};

export function useCreateTugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: TugasMutationPayload) => {
      const petugasIds = Array.isArray(data.id_petugas)
        ? data.id_petugas
        : [data.id_petugas];
      return api('/tugas', {
        method: 'POST',
        body: {
          judul_tugas: data.judul_tugas,
          alamat: data.alamat || null,
          tanggal_tugas: data.tanggal_tugas,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          kode: data.kode ?? null,
          sumber_informasi: data.sumber_informasi ?? null,
          kondisi_lapangan_url: data.kondisi_lapangan_url ?? null,
          petugas_ids: petugasIds,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
    },
  });
}

export function useUpdateTugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      tugasId,
      data,
    }: {
      id?: string;
      tugasId?: string;
      data: Partial<TugasMutationPayload>;
    }) => {
      const targetId = tugasId ?? id ?? '';
      const petugasIds =
        data.id_petugas === undefined
          ? undefined
          : Array.isArray(data.id_petugas)
            ? data.id_petugas
            : [data.id_petugas];
      return api(`/tugas/${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: {
          ...(data.judul_tugas !== undefined ? { judul_tugas: data.judul_tugas } : {}),
          ...(data.alamat !== undefined ? { alamat: data.alamat } : {}),
          ...(data.tanggal_tugas !== undefined ? { tanggal_tugas: data.tanggal_tugas } : {}),
          ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
          ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
          ...(data.kode !== undefined ? { kode: data.kode } : {}),
          ...(data.sumber_informasi !== undefined ? { sumber_informasi: data.sumber_informasi } : {}),
          ...(data.kondisi_lapangan_url !== undefined
            ? { kondisi_lapangan_url: data.kondisi_lapangan_url }
            : {}),
          ...(petugasIds !== undefined ? { petugas_ids: petugasIds } : {}),
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
    },
  });
}

export function useDeleteTugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await api(`/tugas/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        responseType: 'void',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useSubmitTugasLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      tugasId,
      data,
      coordinates,
    }: {
      tugasId: string;
      data: TugasLogFormData;
      coordinates?: { latitude: number; longitude: number; accuracy?: number } | null;
      userId?: string;
      petugasId?: string;
    }) => {
      return api(`/tugas/${encodeURIComponent(tugasId)}/logs`, {
        method: 'POST',
        body: {
          tahapan: data.tahapan,
          latitude: coordinates?.latitude ?? 0,
          longitude: coordinates?.longitude ?? 0,
          deskripsi: data.deskripsi,
          url_foto: ['https://storage.example.test/tugas-foto/placeholder.jpg'],
        },
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tugas', 'detail', variables.tugasId] });
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
    },
  });
}
