--
-- PostgreSQL database dump
--

\restrict uQ86n3frfNmsHAGC2BJwK2vvlG5PwMbqi7i42SaYx1B90zn68EzNewXeZineTts

-- Dumped from database version 17.11
-- Dumped by pg_dump version 18.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.roles (id, nama_role, created_at) VALUES (1, 'petugas', '2026-09-09 13:37:52.748684+00');
INSERT INTO public.roles (id, nama_role, created_at) VALUES (2, 'operator', '2026-09-09 13:37:52.748684+00');
INSERT INTO public.roles (id, nama_role, created_at) VALUES (3, 'kepala_sesi', '2026-09-09 13:37:52.748684+00');


--
-- Data for Name: master_petugas; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.master_petugas (id, id_phl, nama_phl, jenis_kelamin, nik, alamat, no_telp, email, password_hash, role_id, status_aktif, ttd_url, created_at, updated_at, deleted_at) VALUES ('dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'PHL001', 'Budi Santoso', 'L', '1234567890123456', 'Jl. Merdeka No. 1, Jakarta', '081234567890', 'budi@test.local', 'test123', 1, true, NULL, '2026-09-09 13:37:52.748684+00', '2026-09-09 13:37:52.748684+00', NULL);
INSERT INTO public.master_petugas (id, id_phl, nama_phl, jenis_kelamin, nik, alamat, no_telp, email, password_hash, role_id, status_aktif, ttd_url, created_at, updated_at, deleted_at) VALUES ('282ff1f3-1ac1-4733-ae65-a55b0e9d803c', 'OPR001', 'Ahmad Wijaya', 'L', '3456789012345678', 'Jl. Gatot Subroto No. 3, Jakarta', '081234567892', 'ahmad@test.local', 'test123', 2, true, 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tanda-tangan/282ff1f3-1ac1-4733-ae65-a55b0e9d803c/ttd-1796274782773-signature.png', '2026-09-09 13:37:52.748684+00', '2026-09-09 13:37:52.748684+00', NULL);
INSERT INTO public.master_petugas (id, id_phl, nama_phl, jenis_kelamin, nik, alamat, no_telp, email, password_hash, role_id, status_aktif, ttd_url, created_at, updated_at, deleted_at) VALUES ('1aa4f41b-73d8-4349-9ee0-ecf71d3b760b', 'KS001', 'Dr. Hadi Prasetyo', 'L', '4567890123456789', 'Jl. HR Rasuna Said No. 4, Jakarta', '081234567893', 'hadi@test.local', 'test123', 3, true, 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tanda-tangan/1aa4f41b-73d8-4349-9ee0-ecf71d3b760b/ttd-1796285405735-signature.png', '2026-09-09 13:37:52.748684+00', '2026-09-09 13:37:52.748684+00', NULL);
INSERT INTO public.master_petugas (id, id_phl, nama_phl, jenis_kelamin, nik, alamat, no_telp, email, password_hash, role_id, status_aktif, ttd_url, created_at, updated_at, deleted_at) VALUES ('dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'PHL002', 'Siti Rahayu', 'P', '2345678901234567', 'Jl. Sudirman No. 2, Jakarta', '081234567891', 'siti@test.local', 'test123', 1, true, NULL, '2026-09-09 13:37:52.748684+00', '2026-09-09 13:37:52.748684+00', NULL);
INSERT INTO public.master_petugas (id, id_phl, nama_phl, jenis_kelamin, nik, alamat, no_telp, email, password_hash, role_id, status_aktif, ttd_url, created_at, updated_at, deleted_at) VALUES ('92546ede-6d43-4e8a-9eb1-817e6495443e', 'PHL003', 'Yanto', 'L', '2345678901234566', '', '081234567891', 'yanto@test.local', NULL, 1, false, NULL, '2026-12-11 02:11:08.180008+00', '2026-12-11 02:11:08.180008+00', '2026-12-14 16:49:09.293+00');


--
-- Data for Name: cuti; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.cuti (id, id_petugas, jenis_cuti, tgl_mulai, tgl_selesai, alasan, lampiran_url, status_approval, approved_by, catatan_operator, created_at, updated_at) VALUES ('ef7fbec9-bf85-4a1a-abe4-878139303e86', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Tahunan', '2026-12-09', '2026-12-09', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem.', NULL, 'Menunggu', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', NULL, '2026-12-08 06:17:16.852764+00', '2026-12-08 06:20:19.402+00');
INSERT INTO public.cuti (id, id_petugas, jenis_cuti, tgl_mulai, tgl_selesai, alasan, lampiran_url, status_approval, approved_by, catatan_operator, created_at, updated_at) VALUES ('203fd321-475b-4dda-ae83-2fcc583f8107', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Tahunan', '2026-12-06', '2026-12-10', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem.', NULL, 'Disetujui', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', NULL, '2026-12-05 11:48:26.338258+00', '2026-12-05 11:49:29.346+00');


--
-- Data for Name: laporan_header; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.laporan_header (id, jenis_laporan, kelurahan, tanggal_laporan, periode_akhir, status, id_operator, id_kepala_seksi, approved_at, created_at, deleted_at) VALUES ('0f0e1e18-f6c0-4664-9eb4-eff0a5f71b27', 'trimester', 'Kelurahan Kalisari', '2026-11-11', '2027-01-11', 'disetujui', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', '1aa4f41b-73d8-4349-9ee0-ecf71d3b760b', '2026-12-03 08:15:50.109+00', '2026-12-03 07:36:58.920629+00', NULL);
INSERT INTO public.laporan_header (id, jenis_laporan, kelurahan, tanggal_laporan, periode_akhir, status, id_operator, id_kepala_seksi, approved_at, created_at, deleted_at) VALUES ('4445152f-4b9a-4ddc-80a3-55e8b68d6b76', 'harian', 'Kelurahan Kalisari', '2026-12-03', NULL, 'menunggu', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', NULL, NULL, '2026-12-03 07:04:41.145454+00', NULL);
INSERT INTO public.laporan_header (id, jenis_laporan, kelurahan, tanggal_laporan, periode_akhir, status, id_operator, id_kepala_seksi, approved_at, created_at, deleted_at) VALUES ('4c099cb6-153e-4774-be07-7023b592e777', 'harian', 'Kelurahan Kalisari', '2026-12-03', NULL, 'menunggu', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', NULL, NULL, '2026-12-03 07:02:46.419304+00', '2026-12-14 16:41:59.787+00');


--
-- Data for Name: tugas_header; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.tugas_header (id, id_petugas, judul_tugas, alamat, tanggal_tugas, status_tugas, latitude, longitude, kode, sumber_informasi, kondisi_lapangan_url, created_at, updated_at, deleted_at) VALUES ('335e316a-3498-41a1-9b01-27ec7df7ab51', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Pemangkasan Ranting Pohon Penghalang', 'Teluk, Purwokerto, Banyumas, Jawa Tengah, 53145, Indonesia', '2026-12-12', 'Menunggu', -7.44333830, 109.25216420, '3', 'aduan warga', 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg', '2026-12-03 04:04:03.240721+00', '2026-12-03 04:04:03.240721+00', NULL);
INSERT INTO public.tugas_header (id, id_petugas, judul_tugas, alamat, tanggal_tugas, status_tugas, latitude, longitude, kode, sumber_informasi, kondisi_lapangan_url, created_at, updated_at, deleted_at) VALUES ('dd254776-d33a-4a4d-8295-346bbe69792d', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Pengurasan Saluran Air', 'Teluk, Purwokerto, Banyumas, Jawa Tengah, 53145, Indonesia', '2026-12-12', 'Menunggu', -7.44333830, 109.25216420, '3', 'aduan warga', 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg', '2026-12-03 04:03:57.400851+00', '2026-12-03 04:03:57.400851+00', NULL);
INSERT INTO public.tugas_header (id, id_petugas, judul_tugas, alamat, tanggal_tugas, status_tugas, latitude, longitude, kode, sumber_informasi, kondisi_lapangan_url, created_at, updated_at, deleted_at) VALUES ('244190ce-c27e-4ab3-aeb0-75271d195107', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Pembersihan Titik Sampah Liar & Penyapuan Jalan', 'Karangcegak, Banyumas, Central Java, 53183, Indonesia', '2026-12-18', 'Proses', -7.38706674, 109.28201437, '3', 'aduan warga', 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg', '2026-12-03 04:07:02.840058+00', '2026-12-12 08:04:58.09943+00', NULL);
INSERT INTO public.tugas_header (id, id_petugas, judul_tugas, alamat, tanggal_tugas, status_tugas, latitude, longitude, kode, sumber_informasi, kondisi_lapangan_url, created_at, updated_at, deleted_at) VALUES ('56b4ee3e-dcfd-4318-920d-abf5446b2976', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Perbaikan Lampu Taman', 'Karangcegak, Banyumas, Jawa Tengah, 53183, Indonesia', '2026-12-06', 'Proses', -7.38688160, 109.28345830, '1', 'aduan warga', 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg', '2026-12-06 03:39:28.755476+00', '2026-12-06 04:43:02.532374+00', NULL);
INSERT INTO public.tugas_header (id, id_petugas, judul_tugas, alamat, tanggal_tugas, status_tugas, latitude, longitude, kode, sumber_informasi, kondisi_lapangan_url, created_at, updated_at, deleted_at) VALUES ('6cf76bc2-1d42-4156-a30b-b79b03468056', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Perbaikan Trotoar', 'Jalan Raya Padamara, Kalitinggar Kidul, Purbalingga, Central Java, 53372, Indonesia', '2026-12-05', 'Proses', -7.38255170, 109.31290260, '1', 'aduan warga', 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg', '2026-12-05 11:55:14.661876+00', '2026-12-05 12:04:34.906331+00', NULL);


--
-- Data for Name: tugas_log; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('2edc64b9-b1e6-41fa-82a8-de33b58dbd57', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Dalam pengerjaan', -7.43479365, 109.25177765, 'asd', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/244190ce-c27e-4ab3-aeb0-75271d195107/1796271113491-Screenshot_2026-11-23_135143.png"]', '2026-12-03 04:11:54.076702+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('c997c094-b564-4a39-a20d-e01d6d4df297', '6cf76bc2-1d42-4156-a30b-b79b03468056', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Sebelum pengerjaan', -7.38883810, 109.28027750, 'hhaha', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/6cf76bc2-1d42-4156-a-aa5c-e8770a8d02d5/1796472184877-Nad2I6AlPXqgokbEHzDpf-1794812941206.jpg"]', '2026-12-05 12:03:07.171391+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('5fb0da73-dd3f-4c2a-b47e-2c4ec04cdf1c', '6cf76bc2-1d42-4156-a30b-b79b03468056', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Dalam pengerjaan', -7.38883740, 109.28027760, 'bbm', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/6cf76bc2-1d42-4156-a30b-b79b03468056/1796472242643-20221001_125610.jpg"]', '2026-12-05 12:04:05.056551+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('373a30f0-49ed-4052-a0b5-32724d6d57f8', '6cf76bc2-1d42-4156-a30b-b79b03468056', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Setelah pengerjaan', -7.38883790, 109.28027700, 'kkkkjj', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/6cf76bc2-1d42-4156-a30b-b79b03468056/1796472271536-Screenshot_20210812-232701_One_UI_Home.jpg"]', '2026-12-05 12:04:34.906331+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('5df41f92-9b6b-4f65-9764-33c118f21cec', '56b4ee3e-dcfd-4318-920d-abf5446b2976', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Sebelum pengerjaan', -7.38883700, 109.28027720, 'faaaaa', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/56b4ee3e-dcfd-4318-920d-abf5446b2976/1796532180280-20221001_125610.jpg"]', '2026-12-06 04:43:02.532374+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('f8560223-2199-465e-958b-0b93d57bedad', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Setelah pengerjaan', -7.43479365, 109.25177765, 'a', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg"]', '2026-12-03 04:12:12.353399+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('18b81bd8-dee2-45d2-ab10-05c3b9b0d359', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Sebelum pengerjaan', -7.43479365, 109.25177765, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/244190ce-c27e-4ab3-aeb0-75271d195107/1796271088316-kolase-1796271088218.jpg"]', '2026-12-03 04:11:31.289184+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('bf8aa32f-07a0-4a78-93bc-7a3b68eca815', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Sebelum pengerjaan', -7.43479365, 109.25177751, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg"]', '2026-12-03 04:14:11.43334+00');
INSERT INTO public.tugas_log (id, id_tugas, id_petugas, tahapan, latitude, longitude, deskripsi, url_foto, created_at) VALUES ('606bd28c-fd7c-4807-bc78-08118b730455', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Dalam pengerjaan', -7.55273700, 109.19990880, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.', '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/tugas-foto/244190ce-c27e-4ab3-aeb0-75271d195107/1797062697241-screenshot-desktop.png"]', '2026-12-12 08:04:58.09943+00');


--
-- Data for Name: laporan_item; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.laporan_item (id, id_laporan, id_tugas, id_tugas_log, nomor_urut, foto_proses_url, keterangan, created_at) VALUES ('d7c67bfd-defd-4f59-8b45-162b7ff4a2f6', '0f0e1e18-f6c0-4664-9eb4-eff0a5f71b27', 'dd254776-d33a-4a4d-8295-346bbe69792d', NULL, 1, '[]', '', '2026-12-03 07:37:00.445297+00');
INSERT INTO public.laporan_item (id, id_laporan, id_tugas, id_tugas_log, nomor_urut, foto_proses_url, keterangan, created_at) VALUES ('1b52f076-6681-4523-b4b6-82b1b68a105b', '0f0e1e18-f6c0-4664-9eb4-eff0a5f71b27', '335e316a-3498-41a1-9b01-27ec7df7ab51', NULL, 2, '[]', '', '2026-12-03 07:37:00.445297+00');
INSERT INTO public.laporan_item (id, id_laporan, id_tugas, id_tugas_log, nomor_urut, foto_proses_url, keterangan, created_at) VALUES ('2b540bac-a9f9-49e3-a11d-01df5f34c479', '0f0e1e18-f6c0-4664-9eb4-eff0a5f71b27', '244190ce-c27e-4ab3-aeb0-75271d195107', 'f8560223-2199-465e-958b-0b93d57bedad', 3, '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg"]', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.', '2026-12-03 07:37:00.445297+00');
INSERT INTO public.laporan_item (id, id_laporan, id_tugas, id_tugas_log, nomor_urut, foto_proses_url, keterangan, created_at) VALUES ('194ad349-cefd-4e49-8ec3-81fa88949fee', '4445152f-4b9a-4ddc-80a3-55e8b68d6b76', '335e316a-3498-41a1-9b01-27ec7df7ab51', NULL, 1, '[]', '', '2026-12-11 01:07:56.60465+00');
INSERT INTO public.laporan_item (id, id_laporan, id_tugas, id_tugas_log, nomor_urut, foto_proses_url, keterangan, created_at) VALUES ('7b6f0b23-9b6f-4e96-b868-ac9a15fd13f4', '4445152f-4b9a-4ddc-80a3-55e8b68d6b76', '244190ce-c27e-4ab3-aeb0-75271d195107', 'f8560223-2199-465e-958b-0b93d57bedad', 2, '["https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/kondisi-lapangan/sedang_1739932285_IMG-20250217-WA0054-2191479782.jpg"]', 'Lorem ipsum dolor sit met, consectetur dipiscing elit. a', '2026-12-11 01:07:56.60465+00');


--
-- Data for Name: laporan_template_config; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.laporan_template_config (id, nama_lurah, nip_lurah, updated_by, updated_at) VALUES ('a9291d97-80c8-4ae8-bc5f-32b8a372948b', 'Aminah Aisyah', '123523424234231', '1aa4f41b-73d8-4349-9ee0-ecf71d3b760b', '2026-12-03 08:39:12.42466+00');


--
-- Data for Name: penilaian; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.penilaian (id, id_petugas, id_operator, periode_bulan, periode_tahun, skor_displin_kehadiran, skor_tanggung_jawab, skor_kepatuhan, total_nilai, catatan, created_at) VALUES ('6129b22d-1447-4ade-8120-ba122dfc8fb9', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', 6, 2025, 100.00, 96.00, 100.00, DEFAULT, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem. Nullam ultricies rutrum lorem ac dapibus. Morbi nunc risus, consectetur facilisis vehicula varius, convallis non orci. Sed non ligula et arcu consectetur lacinia. Donec nec massa urna. Nunc tellus velit, tristique et tellus consequat, blandit euismod metus. Fusce non porttitor urna. Nunc sed urna vulputate, sollicitudin dolor non, posuere metus.', '2026-09-10 02:13:33.769195+00');
INSERT INTO public.penilaian (id, id_petugas, id_operator, periode_bulan, periode_tahun, skor_displin_kehadiran, skor_tanggung_jawab, skor_kepatuhan, total_nilai, catatan, created_at) VALUES ('c575077e-6738-4513-9dec-33f5ccfc4ec9', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', '282ff1f3-1ac1-4733-ae65-a55b0e9d803c', 6, 2024, 50.00, 80.00, 90.00, DEFAULT, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem. Nullam ultricies rutrum lorem ac dapibus. Morbi nunc risus, consectetur facilisis vehicula varius, convallis non orci. Sed non ligula et arcu consectetur lacinia. Donec nec massa urna. Nunc tellus velit, tristique et tellus consequat, blandit euismod metus. Fusce non porttitor urna. Nunc sed urna vulputate, sollicitudin dolor non, posuere metus.', '2026-09-10 02:04:42.138537+00');


--
-- Data for Name: penilaian_banding; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.penilaian_banding (id, id_penilaian, catatan_petugas, catatan_operator, lampiran_url, status, created_at, reviewed_at) VALUES ('b5588ef6-6715-4d74-944a-f53f6bb00c40', '6129b22d-1447-4ade-8120-ba122dfc8fb9', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. ', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat.', 'https://pfdgeilzhmghveisjjqg.supabase.co/storage/v1/object/public/penilaian-lampiran/6129b22d-1447-4ade-8120-ba122dfc8fb9/1795489147516-2026-01-26_09-54.png', 'Disetujui', '2026-11-24 02:59:08.709827+00', '2026-11-24 03:03:28.987+00');
INSERT INTO public.penilaian_banding (id, id_penilaian, catatan_petugas, catatan_operator, lampiran_url, status, created_at, reviewed_at) VALUES ('d620a095-bbe6-4aa8-95da-d2f7fbfd2509', 'c575077e-6738-4513-9dec-33f5ccfc4ec9', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent vitae sem id orci feugiat placerat. Vestibulum at vestibulum tellus, volutpat tempor sem.', NULL, NULL, 'Menunggu', '2026-12-10 14:21:46.714166+00', NULL);


--
-- Data for Name: tugas_petugas; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.tugas_petugas (id, id_tugas, id_petugas, status_tugas, created_at) VALUES ('db48d321-412a-445d-bf8f-81a38364302d', '6cf76bc2-1d42-4156-a30b-b79b03468056', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Menunggu', '2026-12-05 11:55:14.661876+00');
INSERT INTO public.tugas_petugas (id, id_tugas, id_petugas, status_tugas, created_at) VALUES ('fb4d739c-7413-4c03-a1c8-27af787178c7', '6cf76bc2-1d42-4156-a30b-b79b03468056', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Selesai', '2026-12-05 11:55:14.661876+00');
INSERT INTO public.tugas_petugas (id, id_tugas, id_petugas, status_tugas, created_at) VALUES ('877df403-94d1-46cb-abc3-117dde72b792', '56b4ee3e-dcfd-4318-920d-abf5446b2976', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Menunggu', '2026-12-06 03:39:28.755476+00');
INSERT INTO public.tugas_petugas (id, id_tugas, id_petugas, status_tugas, created_at) VALUES ('85998388-4708-421c-a82a-46d84747de3c', '56b4ee3e-dcfd-4318-920d-abf5446b2976', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Proses', '2026-12-06 03:39:28.755476+00');
INSERT INTO public.tugas_petugas (id, id_tugas, id_petugas, status_tugas, created_at) VALUES ('337d8c55-0e30-4783-b8bb-e4a3d1e9294d', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dd3958b9-9ba1-481a-aa5c-e8770a8d02d5', 'Menunggu', '2026-12-16 00:55:02.594513+00');
INSERT INTO public.tugas_petugas (id, id_tugas, id_petugas, status_tugas, created_at) VALUES ('b57c30c2-6a13-489c-8378-861108d7328e', '244190ce-c27e-4ab3-aeb0-75271d195107', 'dbe41507-53d4-470c-8dd1-6deca0fe73cc', 'Menunggu', '2026-12-16 00:55:02.594513+00');


--
-- Name: roles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.roles_id_seq', 3, true);


--
-- PostgreSQL database dump complete
--

\unrestrict uQ86n3frfNmsHAGC2BJwK2vvlG5PwMbqi7i42SaYx1B90zn68EzNewXeZineTts

