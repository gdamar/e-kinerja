import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file.');
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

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
