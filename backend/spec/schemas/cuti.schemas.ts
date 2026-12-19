import { z } from 'zod';

// Copied from frontend/src/pages/CutiAjuanPage.tsx and
// frontend/src/components/features/cuti/ModalApprovalCuti.tsx.
export const cutiFormSchema = z
  .object({
    jenis_cuti: z.string().min(1, 'Pilih jenis cuti'),
    tgl_mulai: z.string().min(1, 'Tanggal mulai wajib diisi'),
    tgl_selesai: z.string().min(1, 'Tanggal selesai wajib diisi'),
    alasan: z.string().min(1, 'Alasan wajib diisi'),
  })
  .refine(
    (data) => {
      if (data.jenis_cuti === 'Tahunan' && data.tgl_mulai && data.tgl_selesai) {
        return new Date(data.tgl_selesai) >= new Date(data.tgl_mulai);
      }
      return true;
    },
    {
      message: 'Tanggal selesai harus setelah tanggal mulai',
      path: ['tgl_selesai'],
    }
  );

export const cutiApprovalSchema = z.object({
  catatan_operator: z.string(),
});

export const cutiRejectionSchema = z.object({
  catatan_operator: z
    .string()
    .trim()
    .min(1, 'Catatan operator wajib diisi saat menolak pengajuan cuti'),
});

export type CutiFormInput = z.infer<typeof cutiFormSchema>;
export type CutiApprovalInput = z.infer<typeof cutiApprovalSchema>;
export type CutiRejectionInput = z.infer<typeof cutiRejectionSchema>;
