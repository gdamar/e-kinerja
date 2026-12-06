# Bug & Task Progress

## Riwayat Pengerjaan Terkini
- [x] **Fitur Banding Nilai Kinerja Petugas**:
  - DDL tabel `penilaian_banding` & Storage bucket `penilaian-lampiran` di Supabase.
  - Halaman pengajuan banding oleh petugas (`/penilaian/:id/banding`) dengan validasi pending request dan upload bukti lampiran.
  - Halaman persetujuan & penolakan banding oleh operator (`/penilaian/banding`) dengan modal approval & penyesuaian skor.
  - Dialog preview lampiran bukti (`ModalLampiranPreview`) dan dialog rincian riwayat penilaian (`PenilaianDetailModal`).
  - Standardisasi tombol aksi tabel: icon-only button + tooltip putih + perataan tengah (`text-center`).

## Active Issues / Bugs
- [ ] Input laporan tugas: [Modal](../src/components/features/tugas/TugasLogForm.tsx) belum menghandle width untuk tampilan mobile dengan layar small.
