import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as Handlebars from 'handlebars';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly compiledTemplate = Handlebars.compile(
    readFileSync(join(__dirname, '../templates/reset-password.hbs'), 'utf8'),
  );
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    if (host) {
      const port = this.configService.get<number>('SMTP_PORT', 587);
      const secure = this.configService.get<boolean>('SMTP_SECURE', false);
      const user = this.configService.get<string>('SMTP_USER');
      const pass = this.configService.get<string>('SMTP_PASS');

      this.transporter = nodemailer.createTransport({
        service: "GmailWorkspace",
        host,
        port,
        secure,
        ...(user && pass ? { auth: { user, pass } } : {}),
      });
    }
  }

  async sendPasswordResetEmail(
    to: string,
    nama: string,
    resetToken: string,
    ttlMinutes: number,
  ): Promise<void> {
    if (!this.transporter) {
      this.logger.warn('SMTP_HOST belum dikonfigurasi; email reset password tidak dikirim');
      return;
    }

    const baseUrl = this.configService.get<string>('APP_BASE_URL', 'http://localhost:5173');
    const resetUrl = `${baseUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(resetToken)}`;
    const html = this.compiledTemplate({ nama, resetUrl, ttlMinutes });
    const from = this.configService.get<string>('SMTP_FROM', 'E-Kinerja <no-reply@example.com>');

    try {
      await this.transporter.sendMail({
        from,
        to,
        subject: 'Reset Password Akun E-Kinerja',
        html,
      });
    } catch (error) {
      this.logger.error(
        `Gagal mengirim email reset password: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
