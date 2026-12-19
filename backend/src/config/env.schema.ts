import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),

    DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi'),

    JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET minimal 16 karakter'),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    RESET_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(60),

    SUPABASE_URL: z.string().url().optional().or(z.literal('')),
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),

    SMTP_HOST: z.string().optional().default(''),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: z
      .union([z.boolean(), z.string()])
      .transform((val) => val === true || val === 'true')
      .default(false),
    SMTP_USER: z.string().optional().default(''),
    SMTP_PASS: z.string().optional().default(''),
    SMTP_FROM: z.string().optional().default('E-Kinerja <no-reply@example.com>'),
    APP_BASE_URL: z.string().url().default('http://localhost:5173'),
  })
  .superRefine((data, ctx) => {
    const hasUser = Boolean(data.SMTP_USER && data.SMTP_USER.trim().length > 0);
    const hasPass = Boolean(data.SMTP_PASS && data.SMTP_PASS.trim().length > 0);
    if (hasUser !== hasPass) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'SMTP_USER dan SMTP_PASS harus diisi berpasangan atau keduanya dikosongkan',
        path: hasUser ? ['SMTP_PASS'] : ['SMTP_USER'],
      });
    }
  });

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return parsed.data;
}
