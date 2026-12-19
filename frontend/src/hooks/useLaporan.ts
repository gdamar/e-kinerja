import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type {
  JenisLaporan,
  KodePekerjaan,
  LaporanHeader,
  LaporanTemplateConfig,
  StatusLaporan,
  TugasHeader,
  TugasLog,
} from '@/types';

export type TugasLogItem = Omit<TugasLog, 'url_foto'> & {
  url_foto: string[];
};

export interface TugasKandidatItem extends TugasHeader {
  tugas_log?: TugasLogItem[];
  logs?: TugasLogItem[];
  tugas_petugas?: Array<{ id_petugas: string; petugas?: { id: string; nama_phl: string } }>;
}

export interface LaporanItemInput {
  id_tugas: string;
  id_tugas_log?: string | null;
  nomor_urut?: number;
  foto_proses_url?: string[] | null;
  keterangan?: string | null;
}

export function useLaporanList(filters?: {
  jenis?: JenisLaporan | 'all' | null;
  status?: StatusLaporan | 'all' | null;
}) {
  return useQuery({
    queryKey: ['laporan', 'list', filters],
    queryFn: async ({ signal }): Promise<LaporanHeader[]> => {
      const data = await api<LaporanHeader[]>('/laporan', { signal });
      let list = data || [];
      if (filters?.jenis && filters.jenis !== 'all') {
        list = list.filter((item) => item.jenis_laporan === filters.jenis);
      }
      if (filters?.status && filters.status !== 'all') {
        list = list.filter((item) => item.status === filters.status);
      }
      return list;
    },
  });
}

export function useLaporanDetail(laporanId: string) {
  return useQuery({
    queryKey: ['laporan', 'detail', laporanId],
    queryFn: async ({ signal }): Promise<LaporanHeader> => {
      return api<LaporanHeader>(`/laporan/${encodeURIComponent(laporanId)}`, {
        signal,
      });
    },
    enabled: !!laporanId,
  });
}

export function useTugasKandidatLaporan(params: {
  jenis: JenisLaporan;
  kode?: KodePekerjaan | '' | null;
  tanggal?: string;
  periodeAwal?: string;
  periodeAkhir?: string;
}) {
  const enabled =
    params.jenis === 'harian'
      ? !!params.tanggal
      : !!(params.periodeAwal && params.periodeAkhir);

  return useQuery({
    queryKey: ['laporan', 'tugas-kandidat', params],
    queryFn: async ({ signal }): Promise<TugasKandidatItem[]> => {
      const qs = new URLSearchParams();
      if (params.jenis === 'harian' && params.tanggal) {
        qs.set('start_date', params.tanggal);
        qs.set('end_date', params.tanggal);
      } else if (params.periodeAwal && params.periodeAkhir) {
        qs.set('start_date', params.periodeAwal);
        qs.set('end_date', params.periodeAkhir);
      }
      const data = await api<TugasKandidatItem[]>(
        `/laporan/tugas-candidates?${qs.toString()}`,
        { signal },
      );
      let list = (data || []).map((t) => ({
        ...t,
        tugas_log: t.tugas_log ?? t.logs ?? [],
      }));
      if (params.kode) {
        list = list.filter((t) => t.kode === params.kode);
      }
      return list;
    },
    enabled,
  });
}

export function useCreateLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      jenis_laporan: JenisLaporan;
      kelurahan: string;
      tanggal_laporan: string;
      periode_akhir?: string | null;
      id_operator?: string;
      items: LaporanItemInput[];
    }) => {
      return api<LaporanHeader>('/laporan', {
        method: 'POST',
        body: {
          jenis_laporan: input.jenis_laporan,
          kelurahan: input.kelurahan,
          tanggal_laporan: input.tanggal_laporan,
          periode_akhir: input.periode_akhir ?? null,
          items: input.items.map((item, idx) => ({
            id_tugas: item.id_tugas,
            id_tugas_log: item.id_tugas_log ?? null,
            nomor_urut: item.nomor_urut ?? idx + 1,
            foto_proses_url: item.foto_proses_url ?? [],
            keterangan: item.keterangan ?? null,
          })),
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
    },
  });
}

export function useUpdateLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      id?: string;
      laporanId?: string;
      jenis_laporan?: JenisLaporan;
      kelurahan: string;
      tanggal_laporan: string;
      periode_akhir?: string | null;
      items: LaporanItemInput[];
    }) => {
      const targetId = input.laporanId ?? input.id ?? '';
      return api<LaporanHeader>(`/laporan/${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        body: {
          kelurahan: input.kelurahan,
          tanggal_laporan: input.tanggal_laporan,
          periode_akhir: input.periode_akhir ?? null,
          items: input.items.map((item, idx) => ({
            id_tugas: item.id_tugas,
            id_tugas_log: item.id_tugas_log ?? null,
            nomor_urut: item.nomor_urut ?? idx + 1,
            foto_proses_url: item.foto_proses_url ?? [],
            keterangan: item.keterangan ?? null,
          })),
        },
      });
    },
    onSuccess: (_, variables) => {
      const targetId = variables.laporanId ?? variables.id;
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      if (targetId) {
        queryClient.invalidateQueries({ queryKey: ['laporan', 'detail', targetId] });
      }
    },
  });
}

export function useApproveLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: string | { laporanId: string; kepalaSeksiId?: string }) => {
      const laporanId = typeof input === 'string' ? input : input.laporanId;
      return api<LaporanHeader>(
        `/laporan/${encodeURIComponent(laporanId)}/approve`,
        { method: 'POST' },
      );
    },
    onSuccess: (_, input) => {
      const laporanId = typeof input === 'string' ? input : input.laporanId;
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      queryClient.invalidateQueries({ queryKey: ['laporan', 'detail', laporanId] });
    },
  });
}

export function useDeleteLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (laporanId: string) => {
      await api(`/laporan/${encodeURIComponent(laporanId)}`, {
        method: 'DELETE',
        responseType: 'void',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
    },
  });
}

export function useLaporanTemplateConfig() {
  return useQuery({
    queryKey: ['laporan', 'template-config'],
    queryFn: async ({ signal }): Promise<LaporanTemplateConfig | null> => {
      return api<LaporanTemplateConfig | null>('/laporan/template-config', {
        signal,
      });
    },
  });
}

export function useUpsertLaporanTemplateConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      id?: string;
      kelurahan?: string;
      nama_lurah: string;
      nip_lurah: string;
      updated_by?: string;
    }) => {
      return api<LaporanTemplateConfig>('/laporan/template-config', {
        method: 'PUT',
        body: {
          nama_lurah: input.nama_lurah,
          nip_lurah: input.nip_lurah,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan', 'template-config'] });
    },
  });
}

export function useUpdateMySignature() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { petugasId: string; ttdUrl?: string; file?: File }) => {
      return api<{ ttd_url: string }>(
        `/petugas/${encodeURIComponent(input.petugasId)}/signature`,
        {
          method: 'PUT',
          body: {
            ttd_url: input.ttdUrl ?? 'https://storage.example.test/tanda-tangan/signature.png',
          },
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      queryClient.invalidateQueries({ queryKey: ['master_petugas'] });
    },
  });
}
