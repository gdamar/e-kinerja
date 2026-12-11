-- Seed mock data tugas untuk tanggal hari ini (WIB / Asia/Jakarta)
-- Jalankan di Supabase SQL Editor. Aman dijalankan berulang kali (membuat tugas baru untuk hari ini).

DO $$
DECLARE
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::date;
  v_petugas_ids UUID[];
  v_tugas_1 UUID;
  v_tugas_2 UUID;
  v_tugas_3 UUID;
BEGIN
  -- Ambil maksimal 3 petugas aktif
  SELECT ARRAY(
    SELECT mp.id
    FROM public.master_petugas mp
    JOIN public.roles r ON r.id = mp.role_id
    WHERE mp.status_aktif = true
      AND r.role_code = 'petugas'
    ORDER BY mp.nama_phl
    LIMIT 3
  ) INTO v_petugas_ids;

  IF COALESCE(array_length(v_petugas_ids, 1), 0) = 0 THEN
    RAISE EXCEPTION 'Tidak ada petugas aktif dengan role_code = ''petugas'' di master_petugas.';
  END IF;

  -- Tugas 1: Pengurasan saluran air (diassign ke petugas ke-1, dan ke-2 jika ada)
  INSERT INTO public.tugas_header (
    id_petugas,
    judul_tugas,
    alamat,
    latitude,
    longitude,
    tanggal_tugas,
    status_tugas
  ) VALUES (
    v_petugas_ids[1],
    'Pengurasan Saluran Air Jl. Melati',
    'Jl. Melati No. 12, RT 03/RW 02',
    -6.2088,
    106.8456,
    v_today,
    'Menunggu'
  )
  RETURNING id INTO v_tugas_1;

  INSERT INTO public.tugas_petugas (id_tugas, id_petugas, status_tugas)
  VALUES (v_tugas_1, v_petugas_ids[1], 'Menunggu');

  IF array_length(v_petugas_ids, 1) >= 2 THEN
    INSERT INTO public.tugas_petugas (id_tugas, id_petugas, status_tugas)
    VALUES (v_tugas_1, v_petugas_ids[2], 'Menunggu');
  END IF;

  -- Tugas 2: Pemangkasan ranting pohon
  INSERT INTO public.tugas_header (
    id_petugas,
    judul_tugas,
    alamat,
    latitude,
    longitude,
    tanggal_tugas,
    status_tugas
  ) VALUES (
    v_petugas_ids[COALESCE(LEAST(2, array_length(v_petugas_ids, 1)), 1)],
    'Pemangkasan Ranting Pohon Penghalang PJU',
    'Jl. Kenanga Raya, Depan Pos RW 04',
    -6.2115,
    106.8490,
    v_today,
    'Menunggu'
  )
  RETURNING id INTO v_tugas_2;

  INSERT INTO public.tugas_petugas (id_tugas, id_petugas, status_tugas)
  VALUES (
    v_tugas_2,
    v_petugas_ids[COALESCE(LEAST(2, array_length(v_petugas_ids, 1)), 1)],
    'Menunggu'
  );

  -- Tugas 3: Pembersihan sampah liar
  INSERT INTO public.tugas_header (
    id_petugas,
    judul_tugas,
    alamat,
    latitude,
    longitude,
    tanggal_tugas,
    status_tugas
  ) VALUES (
    v_petugas_ids[COALESCE(LEAST(3, array_length(v_petugas_ids, 1)), 1)],
    'Pembersihan Titik Sampah Liar & Penyapuan Jalan',
    'Gang Anggrek, RT 05/RW 01',
    -6.2062,
    106.8421,
    v_today,
    'Menunggu'
  )
  RETURNING id INTO v_tugas_3;

  INSERT INTO public.tugas_petugas (id_tugas, id_petugas, status_tugas)
  VALUES (
    v_tugas_3,
    v_petugas_ids[COALESCE(LEAST(3, array_length(v_petugas_ids, 1)), 1)],
    'Menunggu'
  );
END $$;
