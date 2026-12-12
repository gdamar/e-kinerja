# Todo

## Frontend

- Create Tugas
  - [x] Punya fitur untuk ngepick lokasi dari maps langsung atau cari dari field alamat
  - [x] Hold request create tugas jika salah satu request(database atau storage) gagal(temp resolved)

- List tugas
  - [x] Overflow scrolling
  - [x] Card list tugas overlap sama bottom navbar
  - [x] Hasil search belum muncul/ke filter
  - [x] Tugas yang ada di daftar tugas untuk role petugas harusnya gabisa buat create tugas log

- Form Laporan tugas
  - [x] Maximum width untuk semua field belum diset
  - [x] Create gagal, RLS tabel tugas_log untuk role petugas belom ada
  - [x] Tambahin pin lokasi yang diassign sama kepala seksi dan pin lokasi yang difetch dari lokasi petugas

- Laporan
  - [x] Nama Kelurahan diatur dari konfigurasi template laporan
  - [x] Nama ketua kelompok merupakan nama operator bukan email
  - [x] Bucket tanda tangan hanya dapat menyimpan satu tanda tangan untuk satu user
- Akun
  - [x] Ubah komponen dropdown petugasnya jadi komponen combobox(popover + command)
  - [ ] Data akun gabisa difetch(edge function belom kedeploy)

- Penilaian
  - [ ] Aksi data penilaian diganti jadi hold di halaman mobile
- Map
  - [ ] Jadikan styling pin yang ada di create laporan sebagai default

## Service Workers

- [ ] Offline cache untuk:
  - [ ] Data tugas hari ini
  - [ ] Log laporan dari tugas hari ini
- [ ] Push Notification untuk:
  - [ ] Tugas Baru(Petugas)
  - [ ] Pengajuan Cuti(Operator)

  - [ ] Penilaian Baru(Petugas)
  - [ ] Pengajuan Banding Baru(Operator)
  - [ ] Pengajuan Banding Disetujui/Ditolak(Petugas)

## Bug

- /akun
- [-] Nonaktifkan akun belum fungsi
  - Tambahin flagging field is_active di master_petugas
  - Ubah query fetching, antara join ke service auth supabase dan tabel master_petugas atau cukup master_petugas
- /cuti
  - [x] Tab Menunggu persetujuan
    - Hilangkan card persetujuan cuti, pindahkan list card pengajuan yang ada di dalam menu persetujuan cuti ke tab menunggu
    - Ketika diklik akan mengarahkan ke `cuti/:id`
    - Ketika tombol setuju dan tolak diklik terdapat modal yang berisi catatan **Operator**
    - Tampilkan toast setelah catatan keputusan serta catatan berhasil disubmit
- laporan
  - Tambahin fitur edit laporan
