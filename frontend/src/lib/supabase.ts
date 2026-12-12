import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfiguration } from '@/lib/supabase-config';

const configuration = getSupabaseConfiguration();

if (configuration.status !== 'ready') {
  throw new Error('Supabase configuration is missing or invalid.');
}

export const supabase = createClient(
  configuration.url,
  configuration.publishableKey,
  {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  }
);

// Storage bucket names (must match migration 00006_create_storage.sql)
export const STORAGE_BUCKETS = {
  FOTO_TUGAS: 'tugas-foto',
  LAMPIRAN_CUTI: 'cuti-lampiran',
  LAMPIRAN_BANDING: 'penilaian-lampiran',
  KONDISI_LAPANGAN: 'kondisi-lapangan',
  TANDA_TANGAN: 'tanda-tangan',
} as const;

// Helper to get public URL for storage
export function getStorageUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}
