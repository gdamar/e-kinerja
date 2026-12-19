import {
  resetPasswordRequestSchema,
  smtpConfigSchema,
} from '../../spec/schemas/auth.schemas';
import { pdfDispositionSchema } from '../../src/services/laporan.service';

describe('Zod Contract Schemas', () => {
  describe('resetPasswordRequestSchema', () => {
    it('accepts valid token and matching passwords', () => {
      const result = resetPasswordRequestSchema.safeParse({
        token: 'valid-reset-token',
        newPassword: 'password123',
        confirmPassword: 'password123',
      });
      expect(result.success).toBe(true);
    });

    it('rejects missing token', () => {
      const result = resetPasswordRequestSchema.safeParse({
        token: '',
        newPassword: 'password123',
        confirmPassword: 'password123',
      });
      expect(result.success).toBe(false);
    });

    it('rejects mismatched passwords', () => {
      const result = resetPasswordRequestSchema.safeParse({
        token: 'valid-reset-token',
        newPassword: 'password123',
        confirmPassword: 'different123',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('pdfDispositionSchema', () => {
    it('defaults omitted disposition to inline', () => {
      const result = pdfDispositionSchema.parse({});
      expect(result.disposition).toBe('inline');
    });

    it('accepts inline and attachment', () => {
      expect(pdfDispositionSchema.parse({ disposition: 'inline' }).disposition).toBe('inline');
      expect(pdfDispositionSchema.parse({ disposition: 'attachment' }).disposition).toBe(
        'attachment',
      );
    });

    it('rejects values outside inline|attachment', () => {
      const result = pdfDispositionSchema.safeParse({ disposition: 'download' });
      expect(result.success).toBe(false);
    });
  });

  describe('smtpConfigSchema', () => {
    const validBase = {
      SMTP_HOST: 'smtp.example.test',
      SMTP_PORT: '587',
      SMTP_SECURE: 'false',
      SMTP_FROM: 'noreply@example.test',
      FRONTEND_RESET_URL: 'https://app.example.test/reset-password',
    };

    it('accepts valid config without SMTP credentials', () => {
      const result = smtpConfigSchema.safeParse(validBase);
      expect(result.success).toBe(true);
    });

    it('accepts valid config when both SMTP_USER and SMTP_PASSWORD are provided', () => {
      const result = smtpConfigSchema.safeParse({
        ...validBase,
        SMTP_USER: 'mailer',
        SMTP_PASSWORD: 'secret',
      });
      expect(result.success).toBe(true);
    });

    it('rejects missing host, invalid port, invalid from email, or invalid reset URL', () => {
      expect(smtpConfigSchema.safeParse({ ...validBase, SMTP_HOST: '' }).success).toBe(false);
      expect(smtpConfigSchema.safeParse({ ...validBase, SMTP_PORT: '99999' }).success).toBe(false);
      expect(smtpConfigSchema.safeParse({ ...validBase, SMTP_FROM: 'not-an-email' }).success).toBe(
        false,
      );
      expect(
        smtpConfigSchema.safeParse({ ...validBase, FRONTEND_RESET_URL: 'not-a-url' }).success,
      ).toBe(false);
    });

    it('requires SMTP_USER and SMTP_PASSWORD together when either is configured', () => {
      expect(
        smtpConfigSchema.safeParse({ ...validBase, SMTP_USER: 'only-user' }).success,
      ).toBe(false);
      expect(
        smtpConfigSchema.safeParse({ ...validBase, SMTP_PASSWORD: 'only-password' }).success,
      ).toBe(false);
    });
  });
});
