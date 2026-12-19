import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type StorageBucket =
  | 'kondisi-lapangan'
  | 'tugas-foto'
  | 'cuti-lampiran'
  | 'banding-lampiran'
  | 'tanda-tangan';

const BUCKET_RULES: Record<
  StorageBucket,
  { maxBytes: number; allowedMimeTypes: string[] }
> = {
  'kondisi-lapangan': {
    maxBytes: 2 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  'tugas-foto': {
    maxBytes: 1 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  'tanda-tangan': {
    maxBytes: 1 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },
  'cuti-lampiran': {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  },
  'banding-lampiran': {
    maxBytes: 10 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  },
};

@Injectable()
export class StorageService {
  private client: SupabaseClient | null = null;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.get<string>('SUPABASE_URL');
    const key = this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    if (url && key) {
      this.client = createClient(url, key, {
        auth: { persistSession: false },
      });
    }
  }

  private getClient(): SupabaseClient {
    if (!this.client) {
      throw new InternalServerErrorException({
        code: 'STORAGE_NOT_CONFIGURED',
        message: 'Supabase Storage belum dikonfigurasi di server',
      });
    }
    return this.client;
  }

  validateFile(bucket: StorageBucket, mimeType: string, sizeBytes: number): void {
    const rule = BUCKET_RULES[bucket];
    if (!rule) {
      throw new BadRequestException({ code: 'INVALID_BUCKET', message: 'Bucket tidak dikenal' });
    }
    if (!rule.allowedMimeTypes.includes(mimeType)) {
      throw new BadRequestException({
        code: 'INVALID_FILE_TYPE',
        message: `Tipe file ${mimeType} tidak diizinkan untuk bucket ${bucket}`,
      });
    }
    if (sizeBytes > rule.maxBytes) {
      throw new BadRequestException({
        code: 'FILE_TOO_LARGE',
        message: `Ukuran file melebihi batas maksimum untuk bucket ${bucket}`,
      });
    }
  }

  async uploadFile(
    bucket: StorageBucket,
    path: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<{ path: string; publicUrl: string }> {
    this.validateFile(bucket, mimeType, buffer.length);
    const supabase = this.getClient();

    const { error } = await supabase.storage.from(bucket).upload(path, buffer, {
      contentType: mimeType,
      upsert: true,
    });
    if (error) {
      throw new InternalServerErrorException({
        code: 'STORAGE_UPLOAD_FAILED',
        message: `Gagal mengunggah file: ${error.message}`,
      });
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return { path, publicUrl: data.publicUrl };
  }

  async deleteFile(bucket: StorageBucket, path: string): Promise<void> {
    const supabase = this.getClient();
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) {
      throw new InternalServerErrorException({
        code: 'STORAGE_DELETE_FAILED',
        message: `Gagal menghapus file: ${error.message}`,
      });
    }
  }
}
