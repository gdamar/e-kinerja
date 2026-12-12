CREATE OR REPLACE FUNCTION public.update_laporan_with_items(
  p_laporan_id uuid,
  p_jenis_laporan text,
  p_kelurahan varchar,
  p_tanggal_laporan date,
  p_periode_akhir date DEFAULT NULL,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS public.laporan_header
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_header public.laporan_header;
BEGIN
  SELECT *
  INTO v_header
  FROM public.laporan_header
  WHERE id = p_laporan_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Laporan tidak ditemukan' USING ERRCODE = 'P0002';
  END IF;

  IF v_header.status <> 'menunggu'::public.status_laporan_enum THEN
    RAISE EXCEPTION 'Laporan yang sudah disetujui tidak dapat diedit' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.laporan_header
  SET
    jenis_laporan = p_jenis_laporan::public.jenis_laporan_enum,
    kelurahan = p_kelurahan,
    tanggal_laporan = p_tanggal_laporan,
    periode_akhir = p_periode_akhir
  WHERE id = p_laporan_id
  RETURNING * INTO v_header;

  DELETE FROM public.laporan_item
  WHERE id_laporan = p_laporan_id;

  IF jsonb_typeof(p_items) = 'array' AND jsonb_array_length(p_items) > 0 THEN
    INSERT INTO public.laporan_item (
      id_laporan,
      id_tugas,
      id_tugas_log,
      nomor_urut,
      foto_proses_url,
      keterangan
    )
    SELECT
      p_laporan_id,
      (item->>'id_tugas')::uuid,
      NULLIF(item->>'id_tugas_log', '')::uuid,
      (item->>'nomor_urut')::integer,
      COALESCE(item->'foto_proses_url', '[]'::jsonb),
      COALESCE(item->>'keterangan', '')
    FROM jsonb_array_elements(p_items) AS item;
  END IF;

  RETURN v_header;
END;
$$;

REVOKE ALL ON FUNCTION public.update_laporan_with_items(uuid, text, varchar, date, date, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_laporan_with_items(uuid, text, varchar, date, date, jsonb) TO authenticated;
