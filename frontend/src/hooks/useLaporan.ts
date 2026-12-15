import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, STORAGE_BUCKETS } from '@/lib/supabase';
import type {
  JenisLaporan,
  KodePekerjaan,
  LaporanHeader,
  LaporanTemplateConfig,
  StatusLaporan,
  TugasHeader,
} from '@/types';

export interface TugasKandidatItem extends TugasHeader {
  tugas_petugas?: Array<{
    petugas?: {
      id: string;
      nama_phl: string;
    } | null;
  }>;
  tugas_log?: Array<{
    id: string;
    id_petugas?: string;
    tahapan: 'Sebelum pengerjaan' | 'Dalam pengerjaan' | 'Setelah pengerjaan';
    deskripsi: string;
    url_foto: string[];
    created_at: string;
    petugas?: {
      id: string;
      nama_phl: string;
    } | null;
  }>;
}

export function useLaporanList(filters?: {
  jenis?: JenisLaporan | 'all';
  status?: StatusLaporan | 'all';
}) {
  return useQuery({
    queryKey: ['laporan', 'list', filters],
    queryFn: async () => {
      let query = supabase
        .from('laporan_header')
        .select(
          `
          *,
          operator:master_petugas!id_operator(id, nama_phl, ttd_url),
          kepala_seksi:master_petugas!id_kepala_seksi(id, nama_phl, nik, ttd_url),
          laporan_item(count)
        `
        )
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (filters?.jenis && filters.jenis !== 'all') {
        query = query.eq('jenis_laporan', filters.jenis);
      }
      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as LaporanHeader[];
    },
  });
}

export function useLaporanDetail(laporanId: string) {
  return useQuery({
    queryKey: ['laporan', 'detail', laporanId],
    enabled: Boolean(laporanId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('laporan_header')
        .select(
          `
          *,
          operator:master_petugas!id_operator(id, nama_phl, ttd_url),
          kepala_seksi:master_petugas!id_kepala_seksi(id, nama_phl, nik, ttd_url),
          items:laporan_item(
            *,
            tugas:tugas_header(
              *,
              tugas_petugas(
                petugas:master_petugas(id, nama_phl)
              )
            )
          )
        `
        )
        .eq('id', laporanId)
        .is('deleted_at', null)
        .single();

      if (error) throw error;
      const typed = data as LaporanHeader;
      if (typed.items) {
        typed.items.sort((a, b) => a.nomor_urut - b.nomor_urut);
      }
      return typed;
    },
  });
}

export function useTugasKandidatLaporan(params: {
  jenis: JenisLaporan;
  kode?: KodePekerjaan | '';
  tanggal?: string;
  periodeAwal?: string;
  periodeAkhir?: string;
}) {
  const isReady =
    Boolean(params.kode) &&
    (params.jenis === 'harian'
      ? Boolean(params.tanggal)
      : Boolean(params.periodeAwal && params.periodeAkhir));

  return useQuery({
    queryKey: ['laporan', 'kandidat', params],
    enabled: isReady,
    queryFn: async () => {
      let query = supabase
        .from('tugas_header')
        .select(
          `
          *,
          tugas_petugas(
            petugas:master_petugas(id, nama_phl)
          ),
          tugas_log(
            id,
            id_petugas,
            tahapan,
            deskripsi,
            url_foto,
            created_at,
            petugas:master_petugas(id, nama_phl)
          )
        `
        )
        .eq('kode', params.kode!)
        .is('deleted_at', null)
        .order('tanggal_tugas', { ascending: true });

      if (params.jenis === 'harian' && params.tanggal) {
        query = query.eq('tanggal_tugas', params.tanggal);
      } else if (
        params.jenis === 'trimester' &&
        params.periodeAwal &&
        params.periodeAkhir
      ) {
        query = query
          .gte('tanggal_tugas', params.periodeAwal)
          .lte('tanggal_tugas', params.periodeAkhir);
      }

      const { data, error } = await query;
      if (error) throw error;

      const list = (data ?? []) as TugasKandidatItem[];
      for (const item of list) {
        if (item.tugas_log) {
          item.tugas_log.sort(
            (a, b) =>
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        }
      }
      return list;
    },
  });
}

export interface CreateLaporanInput {
  jenis_laporan: JenisLaporan;
  kelurahan: string;
  tanggal_laporan: string;
  periode_akhir?: string | null;
  id_operator: string;
  items: Array<{
    id_tugas: string;
    id_tugas_log?: string | null;
    nomor_urut: number;
    foto_proses_url: string[];
    keterangan: string;
  }>;
}

export function useCreateLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateLaporanInput) => {
      const { data: header, error: headerError } = await supabase
        .from('laporan_header')
        .insert({
          jenis_laporan: input.jenis_laporan,
          kelurahan: input.kelurahan,
          tanggal_laporan: input.tanggal_laporan,
          periode_akhir: input.periode_akhir ?? null,
          status: 'menunggu',
          id_operator: input.id_operator,
        })
        .select()
        .single();

      if (headerError) throw headerError;

      if (input.items.length > 0) {
        const itemsPayload = input.items.map((item) => ({
          id_laporan: header.id,
          id_tugas: item.id_tugas,
          id_tugas_log: item.id_tugas_log ?? null,
          nomor_urut: item.nomor_urut,
          foto_proses_url: item.foto_proses_url,
          keterangan: item.keterangan,
        }));

        const { error: itemsError } = await supabase
          .from('laporan_item')
          .insert(itemsPayload);

        if (itemsError) throw itemsError;
      }

      return header as LaporanHeader;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
    },
  });
}

export interface UpdateLaporanInput extends Omit<CreateLaporanInput, 'id_operator'> {
  laporanId: string;
}

export function useUpdateLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateLaporanInput) => {
      const { data, error } = await supabase.rpc('update_laporan_with_items', {
        p_laporan_id: input.laporanId,
        p_jenis_laporan: input.jenis_laporan,
        p_kelurahan: input.kelurahan,
        p_tanggal_laporan: input.tanggal_laporan,
        p_periode_akhir: input.periode_akhir ?? null,
        p_items: input.items.map((item) => ({
          id_tugas: item.id_tugas,
          id_tugas_log: item.id_tugas_log ?? null,
          nomor_urut: item.nomor_urut,
          foto_proses_url: item.foto_proses_url,
          keterangan: item.keterangan,
        })),
      });

      if (error) throw error;
      return data as LaporanHeader;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      queryClient.invalidateQueries({
        queryKey: ['laporan', 'detail', variables.laporanId],
      });
    },
  });
}

export function useApproveLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      laporanId,
      kepalaSeksiId,
    }: {
      laporanId: string;
      kepalaSeksiId: string;
    }) => {
      const { data, error } = await supabase
        .from('laporan_header')
        .update({
          status: 'disetujui',
          id_kepala_seksi: kepalaSeksiId,
          approved_at: new Date().toISOString(),
        })
        .eq('id', laporanId)
        .select()
        .single();

      if (error) throw error;
      return data as LaporanHeader;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      queryClient.invalidateQueries({
        queryKey: ['laporan', 'detail', variables.laporanId],
      });
    },
  });
}

export function useDeleteLaporan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (laporanId: string) => {
      const { error } = await supabase
        .from('laporan_header')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', laporanId)
        .eq('status', 'menunggu');

      if (error) throw error;
    },
    onSuccess: (_data, laporanId) => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      queryClient.invalidateQueries({
        queryKey: ['laporan', 'detail', laporanId],
      });
    },
  });
}

export function useLaporanTemplateConfig() {
  return useQuery({
    queryKey: ['laporan', 'template-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('laporan_template_config')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return (data as LaporanTemplateConfig | null) ?? null;
    },
  });
}

export function useUpsertLaporanTemplateConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      kelurahan,
      nama_lurah,
      nip_lurah,
      updated_by,
    }: {
      id?: string;
      kelurahan: string;
      nama_lurah: string;
      nip_lurah: string;
      updated_by: string;
    }) => {
      if (id) {
        const { data, error } = await supabase
          .from('laporan_template_config')
          .update({
            kelurahan,
            nama_lurah,
            nip_lurah,
            updated_by,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data as LaporanTemplateConfig;
      }

      const { data, error } = await supabase
        .from('laporan_template_config')
        .insert({
          kelurahan,
          nama_lurah,
          nip_lurah,
          updated_by,
        })
        .select()
        .single();

      if (error) throw error;
      return data as LaporanTemplateConfig;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan', 'template-config'] });
    },
  });
}

export function useUpdateMySignature() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      petugasId,
      file,
    }: {
      petugasId: string;
      file: File;
    }) => {
      const cleanName = (file.name || 'ttd.png').replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${petugasId}/ttd-${Date.now()}-${cleanName}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKETS.TANDA_TANGAN)
        .upload(filePath, file);

      if (uploadError) {
        throw new Error(`Upload tanda tangan gagal: ${uploadError.message}`);
      }

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKETS.TANDA_TANGAN)
        .getPublicUrl(filePath);

      const { data, error: updateError } = await supabase
        .from('master_petugas')
        .update({ ttd_url: urlData.publicUrl })
        .eq('id', petugasId)
        .select('id, ttd_url')
        .maybeSingle();

      if (updateError || !data) {
        const updateFailure =
          updateError?.message ??
          'Data petugas tidak ditemukan atau tidak dapat diperbarui.';
        const { error: cleanupError } = await supabase.storage
          .from(STORAGE_BUCKETS.TANDA_TANGAN)
          .remove([filePath]);

        if (cleanupError) {
          throw new Error(
            `Pembaruan tanda tangan gagal: ${updateFailure}. ` +
              `File yang sudah diunggah juga gagal dibersihkan: ${cleanupError.message}`
          );
        }

        throw new Error(`Pembaruan tanda tangan gagal: ${updateFailure}`);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['laporan'] });
      queryClient.invalidateQueries({ queryKey: ['petugas'] });
    },
  });
}
