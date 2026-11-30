# Spesifikasi Fitur Laporan

> Berdasarkan FORMAT 1 & FORMAT 2 dari *form_laporan_pengerjaan.pdf* (Laporan Harian & 3 Bulanan Pelaksanaan Penanganan Prasarana dan Sarana Umum Tingkat Kelurahan — Pemprov DKI Jakarta).

---

## 1. Ringkasan Fitur

Fitur ini memungkinkan **Operator** membuat laporan harian maupun 3-bulanan (trimester) atas pelaksanaan penanganan PPSU tingkat kelurahan, berdasarkan data tugas yang sudah ada di sistem. Laporan yang dibuat dapat di-preview dan diekspor sebagai file **PDF** dengan layout yang persis mengikuti format formulir resmi.

**Kepala Seksi** berperan sebagai pemberi persetujuan (approval) atas laporan yang dibuat oleh Operator sebelum laporan dianggap sah.

---

## 2. Role & Hak Akses

| Aksi | Operator | Kepala Seksi | Petugas |
|---|:---:|:---:|:---:|
| Membuat laporan baru | ✅ | ❌ | ❌ |
| Melihat daftar laporan | ✅ | ✅ | ❌ |
| Preview & ekspor PDF | ✅ | ✅ | ❌ |
| Menyetujui laporan | ❌ | ✅ | ❌ |

---

## 3. Format Laporan

### Format 1 — Laporan Harian

Mengacu pada **FORMAT 1** di formulir resmi.

**Header Laporan:**
- Kelurahan *(autofill dari konstanta frontend)*
- Hari *(autofill dari tanggal yang dipilih)*
- Tanggal *(dipilih Operator via date picker)*

**Kolom Tabel:**

| Kolom | Sumber Data | Input |
|---|---|:---:|
| NO | Auto-increment | Otomatis |
| SUMBER INFORMASI | - | Manual oleh Operator |
| KONDISI LAPANGAN | - | Manual oleh Operator |
| PENANGANAN (Pekerjaan PPSU Tingkat Kelurahan) | `tugas_header.judul_tugas` | Otomatis |
| LOKASI | `tugas_header.alamat` | Otomatis |
| PROSES PEKERJAAN | - | Manual oleh Operator *(diisi saat generate)* |
| KETERANGAN | - | Manual oleh Operator *(opsional)* |

> Kolom **SUMBER INFORMASI**, **KONDISI LAPANGAN**, dan **PROSES PEKERJAAN** diisi manual oleh Operator per baris tugas saat proses pembuatan laporan. Contoh isian sumber informasi: *Rencana Kerja, Disposisi Pimpinan, Aduan Warga (JAKI/CRM), Inspeksi Lapangan*, dll.

**Footer:**
- Tanda tangan Koordinator Lapangan *(nama Kepala Seksi yang menyetujui)*
- Tanda tangan Ketua Kelompok *(nama Operator pembuat laporan)*
- Mengetahui Lurah *(kosong / diisi manual setelah cetak)*

---

### Format 2 — Laporan 3 Bulanan (Trimester)

Mengacu pada **FORMAT 2** di formulir resmi.

**Header Laporan:**
- Kelurahan *(autofill dari konstanta frontend)*
- Bulan *(autofill dari rentang bulan yang dipilih)*

**Kolom Tabel:**

| Kolom | Sumber Data | Input |
|---|---|:---:|
| NO | Auto-increment | Otomatis |
| HARI | `tugas_header.tanggal_tugas` (hari) | Otomatis |
| TANGGAL | `tugas_header.tanggal_tugas` (tanggal) | Otomatis |
| PENANGANAN (Pekerjaan PPSU Tingkat Kelurahan) | `tugas_header.judul_tugas` | Otomatis |
| LOKASI | `tugas_header.alamat` | Otomatis |
| PROSES PEKERJAAN | - | Manual oleh Operator *(diisi saat generate)* |
| KETERANGAN | - | Manual oleh Operator *(opsional)* |

> Format trimester tidak memiliki kolom **SUMBER INFORMASI** dan **KONDISI LAPANGAN** (sesuai FORMAT 2 formulir resmi).

---

## 4. Alur Bisnis

### 4.1 Membuat Laporan Harian (Operator)

```
1. Operator membuka halaman Laporan → klik "Buat Laporan Harian"
2. Operator memilih tanggal via date picker
3. Sistem menampilkan daftar tugas pada tanggal tersebut
   (dari tugas_header WHERE tanggal_tugas = tanggal_dipilih)
4. Operator memilih tugas yang akan dimasukkan ke laporan (checkbox)
5. Untuk setiap tugas yang dipilih, Operator mengisi:
   - Sumber Informasi (text input / dropdown pilihan umum)
   - Kondisi Lapangan (textarea)
   - Proses Pekerjaan (textarea)
   - Keterangan (textarea, opsional)
   → Kolom PENANGANAN (judul_tugas) dan LOKASI (alamat) sudah terisi otomatis
6. Operator klik "Preview" → tampil preview PDF di modal/halaman terpisah
7. Operator klik "Simpan Laporan" → laporan tersimpan dengan status "Menunggu Persetujuan"
8. Kepala Seksi mendapat notifikasi / dapat melihat laporan di daftar
9. Kepala Seksi menyetujui → status jadi "Disetujui"
10. Operator (atau Kepala Seksi) dapat ekspor PDF
```

### 4.2 Membuat Laporan 3 Bulanan (Operator)

```
1. Operator membuka halaman Laporan → klik "Buat Laporan 3 Bulanan"
2. Operator memilih rentang bulan (misal: Januari–Maret)
3. Sistem menampilkan daftar tugas dalam rentang tersebut, diurutkan tanggal ascending
4. Operator memilih tugas yang akan dimasukkan ke laporan (checkbox)
5. Untuk setiap tugas yang dipilih, Operator mengisi:
   - Proses Pekerjaan (textarea)
   - Keterangan (textarea, opsional)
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

---

## 5. Struktur Data

### Tabel: `laporan_header`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | uuid | Primary key |
| `jenis_laporan` | enum(`harian`, `trimester`) | Jenis laporan |
| `kelurahan` | varchar | Autofill dari konstanta frontend |
| `tanggal_laporan` | date | Tanggal (harian) atau awal periode (trimester) |
| `periode_akhir` | date / null | Akhir periode (hanya untuk trimester) |
| `status` | enum(`menunggu`, `disetujui`) | Status approval |
| `id_operator` | uuid FK → `master_petugas` | Operator pembuat laporan |
| `id_kepala_seksi` | uuid FK → `master_petugas` / null | Kepala Seksi yang menyetujui |
| `approved_at` | timestamptz / null | Waktu persetujuan |
| `created_at` | timestamptz | Waktu pembuatan |

### Tabel: `laporan_item`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | uuid | Primary key |
| `id_laporan` | uuid FK → `laporan_header` | Referensi ke laporan |
| `id_tugas` | uuid FK → `tugas_header` | Referensi ke tugas |
| `nomor_urut` | integer | Nomor baris di tabel laporan |
| `sumber_informasi` | text / null | Hanya untuk laporan harian |
| `kondisi_lapangan` | text / null | Hanya untuk laporan harian |
| `proses_pekerjaan` | text | Diisi manual oleh Operator |
| `keterangan` | text / null | Opsional |
| `created_at` | timestamptz | Waktu pembuatan |

> Kolom `penanganan` (judul_tugas) dan `lokasi` (alamat) **tidak disimpan** di `laporan_item` — melainkan di-join dari `tugas_header` saat generate PDF agar tetap sinkron jika data tugas diubah.

---

## 6. Kolom Multi-Petugas

Karena satu tugas bisa memiliki lebih dari satu petugas (via `tugas_petugas`), **satu tugas = satu baris** di tabel laporan. Nama petugas yang terlibat digabung dalam satu cell, format: `Budi Santoso, Andi Rahman, Siti Rahayu`.

---

## 7. Output PDF

Layout PDF mengikuti **persis** format formulir resmi:

- **Format 1 (Harian):** Kop surat, header identitas (Kelurahan/Hari/Tanggal), tabel 7 kolom, blok tanda tangan 3 pihak, keterangan kolom di bawah.
- **Format 2 (Trimester):** Kop surat, header identitas (Kelurahan/Bulan), tabel 7 kolom (tanpa Sumber Informasi & Kondisi Lapangan, ada kolom Hari & Tanggal), blok tanda tangan 3 pihak, keterangan kolom di bawah.

**Teknologi ekspor:** Kandidat library — `jsPDF` + `html2canvas`, atau `@react-pdf/renderer`.

Preview PDF ditampilkan di dalam modal atau halaman terpisah menggunakan `<iframe>` atau komponen PDF viewer sebelum Operator menyimpan/mengekspor laporan.

---

## 8. Referensi

- Formulir resmi: [`public/specs/laporan/references/form_laporan_pengerjaan.pdf`](./references/form_laporan_pengerjaan.pdf)
- Contoh pengisian nyata: [Laporan Kerja Harian PPSU Juli 2022 — Scribd](https://www.scribd.com/document/579979703/Laporan-Kerja-Harian-PPSU-Juli-2022)
- Contoh progres pekerjaan: [Laporan Progres Pekerjaan PPSU Juli 2022 — Scribd](https://www.scribd.com/document/579983416/Laporan-Progres-Pekerjaan-PPSU-Juli-2022)
