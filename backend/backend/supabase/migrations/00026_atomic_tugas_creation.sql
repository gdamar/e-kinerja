CREATE OR REPLACE FUNCTION public.create_tugas_with_petugas(
  p_tugas_id uuid,
  p_assigned_petugas_ids uuid[],
  p_judul_tugas varchar,
  p_alamat varchar,
  p_latitude numeric,
  p_longitude numeric,
  p_tanggal_tugas date,
  p_kode public.kode_pekerjaan_enum,
  p_sumber_informasi text,
  p_kondisi_lapangan_url text
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(array_length(p_assigned_petugas_ids, 1), 0) = 0 THEN
    RAISE EXCEPTION 'At least one petugas must be assigned';
  END IF;

  INSERT INTO public.tugas_header (
    id,
    id_petugas,
    judul_tugas,
    alamat,
    latitude,
    longitude,
    tanggal_tugas,
    status_tugas,
    kode,
    sumber_informasi,
    kondisi_lapangan_url
  )
  VALUES (
    p_tugas_id,
    p_assigned_petugas_ids[1],
    p_judul_tugas,
    p_alamat,
    p_latitude,
    p_longitude,
    p_tanggal_tugas,
    'Menunggu',
    p_kode,
    p_sumber_informasi,
    p_kondisi_lapangan_url
  );

  INSERT INTO public.tugas_petugas (id_tugas, id_petugas, status_tugas)
  SELECT p_tugas_id, assigned.petugas_id, 'Menunggu'
  FROM unnest(p_assigned_petugas_ids) AS assigned(petugas_id);
END;
$$;

REVOKE ALL ON FUNCTION public.create_tugas_with_petugas(
  uuid,
  uuid[],
  varchar,
  varchar,
  numeric,
  numeric,
  date,
  public.kode_pekerjaan_enum,
  text,
  text
) FROM PUBLIC;

REVOKE ALL ON FUNCTION public.create_tugas_with_petugas(
  uuid,
  uuid[],
  varchar,
  varchar,
  numeric,
  numeric,
  date,
  public.kode_pekerjaan_enum,
  text,
  text
) FROM anon;

GRANT EXECUTE ON FUNCTION public.create_tugas_with_petugas(
  uuid,
  uuid[],
  varchar,
  varchar,
  numeric,
  numeric,
  date,
  public.kode_pekerjaan_enum,
  text,
  text
) TO authenticated;

DROP POLICY IF EXISTS "kondisi_lapangan_staff_upload" ON storage.objects;
CREATE POLICY "kondisi_lapangan_staff_upload" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'kondisi-lapangan'
    AND public.is_staff()
  );

DROP POLICY IF EXISTS "kondisi_lapangan_owner_delete" ON storage.objects;
CREATE POLICY "kondisi_lapangan_owner_delete" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'kondisi-lapangan'
    AND split_part(name, '/', 1) = auth.uid()::text
  );
