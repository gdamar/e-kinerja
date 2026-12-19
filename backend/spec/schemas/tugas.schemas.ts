import { z } from 'zod';

// Copied from frontend/src/pages/TugasNewPage.tsx and
// frontend/src/components/features/tugas/TugasLogForm.tsx.
export const tugasFormSchema = z.object({
  judul_tugas: z.string().min(1, 'Judul wajib diisi'),
  alamat: z.string().min(1, 'Alamat wajib diisi'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  tanggal_tugas: z.string().min(1, 'Tanggal wajib diisi'),
  kode: z.enum(['1', '2', '3', '4', '5', '6']).optional(),
  sumber_informasi: z.string().optional(),
});

export const tugasLogFormSchema = z.object({
  deskripsi: z.string().min(1, 'Deskripsi wajib diisi'),
});

export const tugasStatusSchema = z.enum(['Menunggu', 'Proses', 'Selesai']);
export const tugasStageSchema = z.enum([
  'Sebelum pengerjaan',
  'Dalam pengerjaan',
  'Setelah pengerjaan',
]);
export const tugasCodeSchema = z.enum(['1', '2', '3', '4', '5', '6']);

export type TugasFormInput = z.infer<typeof tugasFormSchema>;
export type TugasLogFormInput = z.infer<typeof tugasLogFormSchema>;
