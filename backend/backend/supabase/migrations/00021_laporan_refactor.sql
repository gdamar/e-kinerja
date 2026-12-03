-- Migration: Fitur Laporan Harian & 3 Bulanan (Trimester) + Konfigurasi Template & Tanda Tangan

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'kode_pekerjaan_enum') THEN
    CREATE TYPE kode_pekerjaan_enum AS ENUM ('1', '2', '3', '4', '5', '6');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'jenis_laporan_enum') THEN
    CREATE TYPE jenis_laporan_enum AS ENUM ('harian', 'trimester');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_laporan_enum') THEN
    CREATE TYPE status_laporan_enum AS ENUM ('menunggu', 'disetujui');
  END IF;
END $$;

ALTER TABLE master_petugas
  ADD COLUMN IF NOT EXISTS ttd_url text;

CREATE TABLE IF NOT EXISTS laporan_template_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_lurah varchar NOT NULL,
  nip_lurah varchar NOT NULL,
  updated_by uuid REFERENCES master_petugas(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE tugas_header
  ADD COLUMN IF NOT EXISTS kode kode_pekerjaan_enum,
  ADD COLUMN IF NOT EXISTS sumber_informasi text,
  ADD COLUMN IF NOT EXISTS kondisi_lapangan_url text;

CREATE TABLE IF NOT EXISTS laporan_header (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jenis_laporan jenis_laporan_enum NOT NULL,
  kelurahan varchar NOT NULL,
  tanggal_laporan date NOT NULL,
  periode_akhir date,
  status status_laporan_enum NOT NULL DEFAULT 'menunggu',
  id_operator uuid NOT NULL REFERENCES master_petugas(id),
  id_kepala_seksi uuid REFERENCES master_petugas(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS laporan_item (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_laporan uuid NOT NULL REFERENCES laporan_header(id) ON DELETE CASCADE,
  id_tugas uuid NOT NULL REFERENCES tugas_header(id) ON DELETE RESTRICT,
  id_tugas_log uuid REFERENCES tugas_log(id) ON DELETE SET NULL,
  nomor_urut integer NOT NULL,
  foto_proses_url jsonb,
  keterangan text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id_laporan, id_tugas)
);

-- Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('kondisi-lapangan', 'kondisi-lapangan', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('tanda-tangan', 'tanda-tangan', true, 1048576, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
