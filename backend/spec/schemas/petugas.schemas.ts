import { z } from 'zod';

// Copied from frontend/src/pages/PetugasFormPage.tsx.
export const petugasFormSchema = z.object({
  nik: z.string().length(16, 'NIK harus 16 digit').regex(/^\d+$/, 'NIK harus berupa angka'),
  nama_phl: z.string().min(1, 'Nama wajib diisi'),
  jenis_kelamin: z.enum(['L', 'P'], {
    required_error: 'Pilih jenis kelamin',
  }),
  alamat: z.string().optional(),
  no_telp: z.string().optional(),
  email: z.string().email('Email tidak valid').min(1, 'Email wajib diisi'),
  role_id: z.string().min(1, 'Pilih role'),
  status_aktif: z.boolean(),
});

export type PetugasFormInput = z.infer<typeof petugasFormSchema>;
