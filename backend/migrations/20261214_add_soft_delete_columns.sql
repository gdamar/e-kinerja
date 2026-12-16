ALTER TABLE public.tugas_header
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_tugas_header_active_tanggal
  ON public.tugas_header (tanggal_tugas DESC, created_at DESC)
  WHERE deleted_at IS NULL;

ALTER TABLE public.laporan_header
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_laporan_header_active_created
  ON public.laporan_header (created_at DESC)
  WHERE deleted_at IS NULL;

ALTER TABLE public.master_petugas
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_master_petugas_active_nama
  ON public.master_petugas (nama_phl)
  WHERE deleted_at IS NULL;
