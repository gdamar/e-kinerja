import { z } from 'zod';

// Copied from frontend/src/pages/PenilaianFormPage.tsx,
// PenilaianAjuBandingPage.tsx, and the approve/reject banding modals.
export const penilaianFormSchema = z.object({
  id_petugas: z.string().min(1, 'Pilih petugas'),
  periode_bulan: z.string().min(1, 'Pilih bulan'),
  periode_tahun: z.string().min(1, 'Pilih tahun'),
  skor_displin_kehadiran: z.number().min(0).max(100),
  skor_tanggung_jawab: z.number().min(0).max(100),
  skor_kepatuhan: z.number().min(0).max(100),
  catatan: z.string().optional(),
});

export const penilaianBandingFormSchema = z.object({
  catatan_petugas: z
    .string()
    .min(10, 'Jelaskan alasan pengajuan banding minimal 10 karakter'),
});

export const approvePenilaianBandingSchema = z.object({
  skor_displin_kehadiran: z.number().min(0, 'Minimal 0').max(100, 'Maksimal 100'),
  skor_tanggung_jawab: z.number().min(0, 'Minimal 0').max(100, 'Maksimal 100'),
  skor_kepatuhan: z.number().min(0, 'Minimal 0').max(100, 'Maksimal 100'),
  catatan_operator: z.string().min(1, 'Catatan operator wajib diisi saat menyetujui'),
});

export const rejectPenilaianBandingSchema = z.object({
  catatan_operator: z.string().min(5, 'Catatan penolakan minimal 5 karakter'),
});

export type PenilaianFormInput = z.infer<typeof penilaianFormSchema>;
export type PenilaianBandingFormInput = z.infer<typeof penilaianBandingFormSchema>;
export type ApprovePenilaianBandingInput = z.infer<typeof approvePenilaianBandingSchema>;
export type RejectPenilaianBandingInput = z.infer<typeof rejectPenilaianBandingSchema>;
