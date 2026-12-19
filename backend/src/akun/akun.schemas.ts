import { z } from 'zod';

export const createAkunSchema = z.object({
  petugas_id: z.string().uuid('petugas_id harus UUID valid'),
  email: z.string().email('Email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  is_active: z.boolean().optional().default(true),
});

export const updateAkunSchema = z.object({
  email: z.string().email('Email tidak valid').optional(),
  is_active: z.boolean().optional(),
  role_id: z.number().int().positive().optional(),
});

export const adminResetPasswordSchema = z.object({
  new_password: z.string().min(6, 'Password baru minimal 6 karakter'),
});

export type CreateAkunInput = z.infer<typeof createAkunSchema>;
export type UpdateAkunInput = z.infer<typeof updateAkunSchema>;
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;
