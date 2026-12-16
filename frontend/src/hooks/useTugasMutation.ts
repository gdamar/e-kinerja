import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { KodePekerjaan, TugasFormData, TugasLogFormData } from '@/types';
import { STORAGE_BUCKETS } from '@/lib/supabase';
import { isTaskForToday } from '@/lib/utils';
import { createImageCollage } from '@/lib/image-collage';

interface CreateTugasData extends Omit<TugasFormData, 'id_petugas'> {
  id_petugas: string[];
  kode?: KodePekerjaan | null;
  sumber_informasi?: string | null;
  kondisi_lapangan_file?: File | null;
}

interface UpdateTugasData extends Omit<TugasFormData, 'id_petugas'> {
  id_petugas: string[];
  kode?: KodePekerjaan | null;
  sumber_informasi?: string | null;
  kondisi_lapangan_file?: File | null;
  kondisi_lapangan_url?: string | null;
}

export function useCreateTugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTugasData) => {
      const tugasId = crypto.randomUUID();
      let kondisiLapanganPath: string | null = null;
      let kondisiLapanganUrl: string | null = null;
      if (data.kondisi_lapangan_file) {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          throw new Error(`Memeriksa sesi login gagal: ${sessionError.message}`);
        }
        if (!sessionData.session) {
          throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
        }

        const cleanName = (data.kondisi_lapangan_file.name || 'kondisi.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
        kondisiLapanganPath = `${sessionData.session.user.id}/${tugasId}/${Date.now()}-${cleanName}`;
      }

      try {
        if (data.kondisi_lapangan_file && kondisiLapanganPath) {
          const { error: uploadError } = await supabase.storage
            .from(STORAGE_BUCKETS.KONDISI_LAPANGAN)
            .upload(kondisiLapanganPath, data.kondisi_lapangan_file);

          if (uploadError) {
            throw new Error(`Upload foto kondisi lapangan gagal: ${uploadError.message}`);
          }

          const { data: urlData } = supabase.storage
            .from(STORAGE_BUCKETS.KONDISI_LAPANGAN)
            .getPublicUrl(kondisiLapanganPath);
          kondisiLapanganUrl = urlData.publicUrl;
        }

        const { error: createError } = await supabase.rpc('create_tugas_with_petugas', {
          p_tugas_id: tugasId,
          p_assigned_petugas_ids: data.id_petugas,
          p_judul_tugas: data.judul_tugas,
          p_alamat: data.alamat,
          p_latitude: data.latitude ?? null,
          p_longitude: data.longitude ?? null,
          p_tanggal_tugas: data.tanggal_tugas,
          p_kode: data.kode ?? null,
          p_sumber_informasi: data.sumber_informasi ?? null,
          p_kondisi_lapangan_url: kondisiLapanganUrl,
        });

        if (createError) {
          throw new Error(`Simpan tugas gagal: ${createError.message}`);
        }
      } catch (error) {
        if (kondisiLapanganPath) {
          const { error: cleanupError } = await supabase.storage
            .from(STORAGE_BUCKETS.KONDISI_LAPANGAN)
            .remove([kondisiLapanganPath]);

          if (cleanupError) {
            const message = error instanceof Error ? error.message : String(error);
            throw Object.assign(
              new Error(`${message}. Pembersihan foto kondisi lapangan juga gagal: ${cleanupError.message}`),
              { cause: error }
            );
          }
        }
        throw error;
      }

      return { id: tugasId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
    },
  });
}

export function useUpdateTugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ tugasId, data }: { tugasId: string; data: UpdateTugasData }) => {
      let nextKondisiUrl = data.kondisi_lapangan_url;
      if (data.kondisi_lapangan_file) {
        const cleanName = (data.kondisi_lapangan_file.name || 'kondisi.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
        const filePath = `${tugasId}/${Date.now()}-${cleanName}`;
        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKETS.KONDISI_LAPANGAN)
          .upload(filePath, data.kondisi_lapangan_file);

        if (uploadError) {
          throw new Error(`Upload foto kondisi lapangan gagal: ${uploadError.message}`);
        }

        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKETS.KONDISI_LAPANGAN)
          .getPublicUrl(filePath);

        nextKondisiUrl = urlData.publicUrl;
      }

      // 1. Update tugas_header
      const { error: updateError } = await supabase
        .from('tugas_header')
        .update({
          id_petugas: data.id_petugas[0], // Primary petugas
          judul_tugas: data.judul_tugas,
          alamat: data.alamat,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          tanggal_tugas: data.tanggal_tugas,
          kode: data.kode ?? null,
          sumber_informasi: data.sumber_informasi ?? null,
          ...(nextKondisiUrl !== undefined ? { kondisi_lapangan_url: nextKondisiUrl } : {}),
        })
        .eq('id', tugasId);

      if (updateError) throw updateError;

      // 2. Delete existing junction records
      const { error: deleteError } = await supabase
        .from('tugas_petugas')
        .delete()
        .eq('id_tugas', tugasId);

      if (deleteError) throw deleteError;

      // 3. Insert ALL assigned petugas into the junction table
      const junctionRecords = data.id_petugas.map((petugasId) => ({
        id_tugas: tugasId,
        id_petugas: petugasId,
        status_tugas: 'Menunggu' as const,
      }));

      const { error: junctionError } = await supabase
        .from('tugas_petugas')
        .insert(junctionRecords);

      if (junctionError) throw new Error(`Simpan tugas_petugas gagal: ${junctionError.message}`);

      return { id: tugasId };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
    },
  });
}

export function useDeleteTugas() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (tugasId: string) => {
      const { error } = await supabase
        .from('tugas_header')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', tugasId);

      if (error) throw error;
    },
    onSuccess: (_data, tugasId) => {
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
      queryClient.invalidateQueries({ queryKey: ['tugas', 'detail', tugasId] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'stats'] });
    },
  });
}

export function useSubmitTugasLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      tugasId,
      petugasId,
      data,
      coordinates,
    }: {
      tugasId: string;
      petugasId?: string;
      data: TugasLogFormData;
      coordinates: { latitude: number; longitude: number };
    }) => {
      // 0. Verify that the task is scheduled for today
      const { data: headerData, error: headerError } = await supabase
        .from('tugas_header')
        .select('tanggal_tugas')
        .eq('id', tugasId)
        .single();

      if (headerError) {
        throw new Error(`Gagal memverifikasi tugas: ${headerError.message}`);
      }

      if (!isTaskForToday(headerData?.tanggal_tugas)) {
        throw new Error('Pembuatan laporan hanya diperbolehkan pada tanggal pelaksanaan tugas hari ini.');
      }

      // 1. Combine photos into 1 collage image and upload to Supabase Storage
      const uploadedUrls: string[] = [];
      const collageFile = await createImageCollage(data.url_foto);
      const cleanName = (collageFile.name || 'kolase.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${tugasId}/${Date.now()}-${cleanName}`;
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKETS.FOTO_TUGAS)
        .upload(fileName, collageFile);

      if (uploadError) {
        throw new Error(`Upload foto gagal (${collageFile.name}): ${uploadError.message}`);
      }

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKETS.FOTO_TUGAS)
        .getPublicUrl(fileName);

      uploadedUrls.push(urlData.publicUrl);

      // 2. Insert log with id_petugas
      const logPayload: Record<string, unknown> = {
        id_tugas: tugasId,
        tahapan: data.tahapan,
        deskripsi: data.deskripsi,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        url_foto: uploadedUrls,
      };

      if (petugasId) {
        logPayload.id_petugas = petugasId;
      }

      const { data: log, error: logError } = await supabase
        .from('tugas_log')
        .insert(logPayload)
        .select()
        .single();

      if (logError) {
        throw new Error(`Simpan tugas_log gagal: ${logError.message}`);
      }

      // 3. Update individual status on tugas_petugas
      const newStatus = data.tahapan === 'Setelah pengerjaan' ? 'Selesai' : 'Proses';
      if (petugasId) {
        await supabase
          .from('tugas_petugas')
          .update({ status_tugas: newStatus })
          .eq('id_tugas', tugasId)
          .eq('id_petugas', petugasId);
      }

      return log;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tugas', 'detail', variables.tugasId] });
      queryClient.invalidateQueries({ queryKey: ['tugas'] });
    },
  });
}
