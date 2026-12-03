# Spesifikasi Fitur Laporan

> Berdasarkan FORMAT 1 & FORMAT 2 dari _form_laporan_pengerjaan.pdf_ (Laporan Harian & 3 Bulanan Pelaksanaan Penanganan Prasarana dan Sarana Umum Tingkat Kelurahan — Pemprov DKI Jakarta).

---

## 1. Ringkasan Fitur

Fitur ini memungkinkan **Operator** membuat laporan harian maupun 3-bulanan (trimester) atas pelaksanaan penanganan PPSU tingkat kelurahan, berdasarkan data tugas yang sudah ada di sistem. Laporan yang dibuat dapat di-preview dan diekspor sebagai file **PDF** dengan layout yang persis mengikuti format formulir resmi.

**Kepala Seksi** berperan sebagai pemberi persetujuan (approval) atas laporan yang dibuat oleh Operator sebelum laporan dianggap sah.

---

## 2. Role & Hak Akses

| Aksi                   | Operator | Kepala Seksi | Petugas |
| ---------------------- | :------: | :----------: | :-----: |
| Membuat laporan baru   |    ✅    |      ❌      |   ❌    |
| Melihat daftar laporan |    ✅    |      ✅      |   ❌    |
| Preview & ekspor PDF   |    ✅    |      ✅      |   ❌    |
| Menyetujui laporan     |    ❌    |      ✅      |   ❌    |

---

## 3. Format Laporan

### Format 1 — Laporan Harian

Mengacu pada **FORMAT 1** di formulir resmi.

**Header Laporan:**

- Kelurahan _(autofill dari konstanta frontend)_
- Hari _(autofill dari tanggal yang dipilih)_
- Tanggal _(dipilih Operator via date picker)_

**Kolom Tabel:**

| Kolom                                         | Sumber Data                                    |              Input               |
| --------------------------------------------- | ---------------------------------------------- | :------------------------------: |
| NO                                            | Auto-increment                                 |             Otomatis             |
| SUMBER INFORMASI                              | `tugas_header.sumber_informasi`                | Otomatis (diisi saat buat tugas) |
| KONDISI LAPANGAN                              | `tugas_header.kondisi_lapangan_url` (foto)     | Otomatis (diisi saat buat tugas) |
| PENANGANAN (Pekerjaan PPSU Tingkat Kelurahan) | `tugas_header.judul_tugas`                     |             Otomatis             |
| LOKASI                                        | `tugas_header.alamat`                          |             Otomatis             |
| PROSES PEKERJAAN                              | `tugas_log.url_foto` (foto progres pengerjaan) |    Otomatis / Pilih dari log     |
| KETERANGAN                                    | `tugas_log.deskripsi`                          |     Otomatis (dapat diedit)      |

> - Kolom **SUMBER INFORMASI** dan **KONDISI LAPANGAN** diisi oleh Kepala Seksi saat pembuatan tugas (bukan saat pembuatan laporan). Kolom ini otomatis ditarik dari `tugas_header` ke baris laporan.
>   - `sumber_informasi`: input teks biasa. Contoh isian: _Rencana Kerja, Disposisi Pimpinan, Aduan Warga (JAKI/CRM), Inspeksi Lapangan_, dll.
>   - `kondisi_lapangan_url`: foto kondisi lapangan, diunggah sebagai gambar (maks. 1 file, < 2 MB) dan disimpan di **Supabase Storage**.
> - Kolom **PROSES PEKERJAAN** menampilkan **1 gambar kolase** progres pengerjaan per baris tugas, yang diambil dari `tugas_log.url_foto` tahapan **`Finished`** (tahapan `Before` & `Ongoing` dieliminasi dari pilihan laporan). Saat petugas mengunggah lebih dari 1 foto pada log tugas, sistem otomatis menggabungkannya menjadi 1 gambar kolase sebelum disimpan ke Supabase Storage.
> - Kolom **KETERANGAN** terisi otomatis dari `tugas_log.deskripsi` log `Finished` yang dipilih dan tetap dapat disesuaikan oleh Operator (opsional).

**Footer:**
-4/0AUn6Hd_WbwbXOutSbzEb7jtZZhUE7cKIRQzP6cOLTzgBBQFhVvr4AhSbAOU0AcS5LHlZkg Tanda tangan Koordinator Lapangan _(nama Kepala Seksi yang menyetujui)_

- Tanda tangan Ketua Kelompok _(nama Operator pembuat laporan)_
- Mengetahui Lurah _(kosong / diisi manual setelah cetak)_

---

### Format 2 — Laporan 3 Bulanan (Trimester)

Mengacu pada **FORMAT 2** di formulir resmi.

**Header Laporan:**

- Kelurahan _(autofill dari konstanta frontend)_
- Bulan _(autofill dari rentang bulan yang dipilih)_

**Kolom Tabel:**

| Kolom                                         | Sumber Data                                    |           Input           |
| --------------------------------------------- | ---------------------------------------------- | :-----------------------: |
| NO                                            | Auto-increment                                 |         Otomatis          |
| HARI                                          | `tugas_header.tanggal_tugas` (hari)            |         Otomatis          |
| TANGGAL                                       | `tugas_header.tanggal_tugas` (tanggal)         |         Otomatis          |
| PENANGANAN (Pekerjaan PPSU Tingkat Kelurahan) | `tugas_header.judul_tugas`                     |         Otomatis          |
| LOKASI                                        | `tugas_header.alamat`                          |         Otomatis          |
| PROSES PEKERJAAN                              | `tugas_log.url_foto` (foto progres pengerjaan) | Otomatis / Pilih dari log |
| KETERANGAN                                    | `tugas_log.deskripsi`                          |  Otomatis (dapat diedit)  |

> Format trimester tidak memiliki kolom **SUMBER INFORMASI** dan **KONDISI LAPANGAN** (sesuai FORMAT 2 formulir resmi). Kedua kolom tersebut tetap tersedia di `tugas_header` namun tidak ditampilkan pada laporan trimester.

---

## 4. Alur Bisnis

### 4.1 Membuat Laporan Harian (Operator)

```
1. Operator membuka halaman Laporan → klik "Buat Laporan Harian"
2. Operator memilih **Kode** pekerjaan (`1`–`6`) dan **tanggal** via date picker
3. Sistem menampilkan daftar tugas pada tanggal dan kode tersebut
   (dari `tugas_header WHERE tanggal_tugas = tanggal_dipilih AND kode = kode_dipilih`) beserta log pengerjaan (`tugas_log`)
   → Kolom SUMBER INFORMASI dan KONDISI LAPANGAN sudah terisi dari `tugas_header`
4. Operator memilih tugas yang akan dimasukkan ke laporan (checkbox)
5. Untuk setiap tugas yang dipilih, Operator:
   - Memilih/mengonfirmasi foto Proses Pekerjaan dari `tugas_log.url_foto`
   - Meninjau/menyesuaikan Keterangan yang terisi otomatis dari `tugas_log.deskripsi` (opsional)
   → Kolom PENANGANAN (judul_tugas), LOKASI (alamat), SUMBER INFORMASI, dan KONDISI LAPANGAN sudah terisi otomatis dari tugas
6. Operator klik "Preview" → tampil preview PDF di modal/halaman terpisah
7. Operator klik "Simpan Laporan" → laporan tersimpan dengan status "Menunggu Persetujuan"
8. Kepala Seksi mendapat notifikasi / dapat melihat laporan di daftar
9. Kepala Seksi menyetujui → status jadi "Disetujui"
10. Operator (atau Kepala Seksi) dapat ekspor PDF
```

### 4.2 Membuat Laporan 3 Bulanan (Operator)

```
1. Operator membuka halaman Laporan → klik "Buat Laporan 3 Bulanan"
2. Operator memilih **Kode** pekerjaan (`1`–`6`) dan **rentang bulan** (misal: Januari–Maret)
3. Sistem menampilkan daftar tugas dalam rentang dan kode tersebut (`WHERE tanggal_tugas BETWEEN periode_awal AND periode_akhir AND kode = kode_dipilih`), diurutkan tanggal ascending, beserta log pengerjaan (`tugas_log`)
4. Operator memilih tugas yang akan dimasukkan ke laporan (checkbox)
5. Untuk setiap tugas yang dipilih, Operator:
   - Memilih/mengonfirmasi foto Proses Pekerjaan dari `tugas_log.url_foto`
   - Meninjau/menyesuaikan Keterangan yang terisi otomatis dari `tugas_log.deskripsi` (opsional)
   → Kolom HARI, TANGGAL, PENANGANAN, LOKASI sudah otomatis
6. Operator klik "Preview" → tampil preview PDF
7. Operator klik "Simpan Laporan" → status "Menunggu Persetujuan"
8. Kepala Seksi menyetujui → status "Disetujui"
9. Ekspor PDF tersedia
```

### 4.3 Approval oleh Kepala Seksi

```
1. Kepala Seksi membuka halaman Laporan
2. Melihat daftar laporan dengan status "Menunggu Persetujuan"
3. Klik laporan → bisa preview isi laporan
4. Klik "Setujui" → status berubah jadi "Disetujui"
   - Nama Kepala Seksi ter-autofill sebagai "Koordinator Lapangan" di footer PDF
```

### 4.4 Pola Interaksi UI Pembuatan Laporan (Wireframe Final)

Mengacu pada [`wireframe_laporan_final.excalidraw`](./references/wireframe_laporan_final.excalidraw):

- **Tampilan Desktop (Alternatif 1 — Inline Accordion):**
  - Header form menampilkan field filter `Kode`, `Tipe`, dan `Tanggal / Periode`.
  - Setiap tugas ditampilkan sebagai card dengan checkbox. Saat dicentang, card **expand ke bawah (inline accordion)** untuk menampilkan data otomatis (`Sumber Informasi`, `Kondisi Lapangan`), pemilih foto log `Finished`, serta **quick-pick chip keterangan** per petugas + `<Textarea>` keterangan.
- **Tampilan Mobile (Kombinasi Alternatif 1 & Alternatif 3):**
  - **Header Form:** Menggunakan desain field header dari **Alternatif 1** (`Kode`, `Tipe`, dan `Tanggal / Periode` tersusun ringkas di atas daftar tugas).
  - **Pemilihan Tugas & Detail:** Menggunakan pendekatan **Alternatif 3 (Bottom Sheet)** — daftar tugas tetap ringkas (menampilkan judul, petugas, dan badge status/jumlah foto `Finished`), dan mengetuk tombol atur pada tugas membuka **Bottom Sheet** untuk memilih foto `Finished` serta chip keterangan tanpa berpindah halaman/route.

---

## 5. Struktur Data

### Perubahan pada Tabel: `tugas_header` (kolom baru)

| Kolom                  | Tipe                                      | Keterangan                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `kode`                 | enum(`1`, `2`, `3`, `4`, `5`, `6`)        | Kode jenis pekerjaan sesuai formulir resmi (`1`: Jalan, `2`: Saluran, `3`: Taman, `4`: Penerangan Jalan Umum, `5`: Kebersihan, `6`: Pengangkutan Sampah). Diisi saat pembuatan tugas oleh Kepala Seksi dan digunakan sebagai filter tugas saat pembuatan laporan. |
| `sumber_informasi`     | text / null                               | Sumber informasi tugas (input teks biasa). Contoh: _Rencana Kerja, Disposisi Pimpinan, Aduan Warga (JAKI/CRM), Inspeksi Lapangan_. Diisi saat pembuatan tugas oleh Kepala Seksi.           |
| `kondisi_lapangan_url` | text / null                               | URL foto kondisi lapangan, diunggah sebagai gambar (maks. 1 file, < 2 MB) dan disimpan di **Supabase Storage** (bucket: `kondisi-lapangan`). Diisi saat pembuatan tugas oleh Kepala Seksi. |

> Ketiga kolom baru ini ditambahkan ke form pembuatan tugas (`/tugas/baru`, `/tugas/:id/edit`). `kode` berupa select enum (`1`–`6`), `sumber_informasi` berupa input teks biasa, dan `kondisi_lapangan_url` berupa image picker (maks. 1 gambar, < 2 MB).

### Tabel: `laporan_header`

| Kolom             | Tipe                              | Keterangan                                     |
| ----------------- | --------------------------------- | ---------------------------------------------- |
| `id`              | uuid                              | Primary key                                    |
| `jenis_laporan`   | enum(`harian`, `trimester`)       | Jenis laporan                                  |
| `kelurahan`       | varchar                           | Autofill dari konstanta frontend               |
| `tanggal_laporan` | date                              | Tanggal (harian) atau awal periode (trimester) |
| `periode_akhir`   | date / null                       | Akhir periode (hanya untuk trimester)          |
| `status`          | enum(`menunggu`, `disetujui`)     | Status approval                                |
| `id_operator`     | uuid FK → `master_petugas`        | Operator pembuat laporan                       |
| `id_kepala_seksi` | uuid FK → `master_petugas` / null | Kepala Seksi yang menyetujui                   |
| `approved_at`     | timestamptz / null                | Waktu persetujuan                              |
| `created_at`      | timestamptz                       | Waktu pembuatan                                |

### Tabel: `laporan_item`

| Kolom             | Tipe                         | Keterangan                                                            |
| ----------------- | ---------------------------- | --------------------------------------------------------------------- |
| `id`              | uuid                         | Primary key                                                           |
| `id_laporan`      | uuid FK → `laporan_header`   | Referensi ke laporan                                                  |
| `id_tugas`        | uuid FK → `tugas_header`     | Referensi ke tugas                                                    |
| `id_tugas_log`    | uuid FK → `tugas_log` / null | Referensi log pengerjaan sumber foto & deskripsi                      |
| `foto_proses_url` | jsonb / text[] / null        | Foto progres pengerjaan dari `tugas_log.url_foto`                     |
| `keterangan`      | text / null                  | Autofill dari `tugas_log.deskripsi` (dapat diedit Operator, opsional) |
| `created_at`      | timestamptz                  | Waktu pembuatan                                                       |

> - Kolom `sumber_informasi` dan `kondisi_lapangan` **tidak disimpan** di `laporan_item` — melainkan di-join dari `tugas_header` saat generate PDF.
> - Nomor urut di handle dari front end
> - Kolom `penanganan` (`judul_tugas`) dan `lokasi` (`alamat`) **tidak disimpan** di `laporan_item` — melainkan di-join dari `tugas_header` saat generate PDF agar tetap sinkron jika data tugas diubah.
> - Kolom **PROSES PEKERJAAN** pada PDF menampilkan gambar dari `foto_proses_url` (atau fallback join ke `tugas_log.url_foto` via `id_tugas_log`).

---

## 6. Kolom Multi-Petugas

Karena satu tugas bisa memiliki lebih dari satu petugas (via `tugas_petugas`), **satu tugas = satu baris** di tabel laporan. Nama petugas yang terlibat digabung dalam satu cell, format: `Budi Santoso, Andi Rahman, Siti Rahayu`.

---

## 7. Output PDF

Layout PDF mengikuti **persis** format formulir resmi:

- **Format 1 (Harian):** Kop surat, header identitas (Kelurahan/Hari/Tanggal), tabel 7 kolom (Sumber Informasi dan Kondisi Lapangan dari `tugas_header`, Proses Pekerjaan merender foto dari `tugas_log.url_foto`, Keterangan dari `tugas_log.deskripsi`), blok tanda tangan 3 pihak, keterangan kolom di bawah.
- **Format 2 (Trimester):** Kop surat, header identitas (Kelurahan/Bulan), tabel 7 kolom (tanpa Sumber Informasi & Kondisi Lapangan, ada kolom Hari & Tanggal, Proses Pekerjaan merender foto dari `tugas_log.url_foto`, Keterangan dari `tugas_log.deskripsi`), blok tanda tangan 3 pihak, keterangan kolom di bawah.

**Teknologi ekspor:** Kandidat library — `jsPDF` + `html2canvas`, atau `@react-pdf/renderer`.

Preview PDF ditampilkan di dalam modal atau halaman terpisah menggunakan `<iframe>` atau komponen PDF viewer sebelum Operator menyimpan/mengekspor laporan.

---

## 8. Referensi

- Formulir resmi: [`public/specs/laporan/references/form_laporan_pengerjaan.pdf`](./references/form_laporan_pengerjaan.pdf)
- Contoh laporan & foto pengerjaan: [`public/specs/laporan/references/APP PPSU 2022 OKE - LAPORAN_u0026FOTO.pdf`](./references/APP%20PPSU%202022%20OKE%20-%20LAPORAN_u0026FOTO.pdf)
- Contoh pengisian nyata: [Laporan Kerja Harian PPSU Juli 2022 — Scribd](https://www.scribd.com/document/579979703/Laporan-Kerja-Harian-PPSU-Juli-2022)
- Contoh progres pekerjaan: [Laporan Progres Pekerjaan PPSU Juli 2022 — Scribd](https://www.scribd.com/document/579983416/Laporan-Progres-Pekerjaan-PPSU-Juli-2022)
