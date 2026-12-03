# Rencana Implementasi Teknis: Refactor Fitur Laporan

> Mengacu pada [`spec.md`](./spec.md) serta referensi resmi [`form_laporan_pengerjaan.pdf`](./references/form_laporan_pengerjaan.pdf) dan [`APP PPSU 2022 OKE - LAPORAN_u0026FOTO.pdf`](./references/APP%20PPSU%202022%20OKE%20-%20LAPORAN_u0026FOTO.pdf).

---

## Goal Description

Mengganti halaman laporan eksisting (`src/pages/LaporanPage.tsx` & `src/hooks/useLaporan.ts` yang saat ini berupa statistik tugas + peta + ekspor CSV) menjadi modul **Laporan Resmi PPSU** yang mendukung:

1. **Laporan Harian (Format 1)** dan **Laporan 3 Bulanan / Trimester (Format 2)**.
2. Pengisian `sumber_informasi` (teks) dan `kondisi_lapangan_url` (upload 1 gambar < 2 MB ke Supabase Storage) langsung saat pembuatan/edit tugas oleh Kepala Seksi.
3. Penarikan otomatis data tugas (`tugas_header`), daftar multi-petugas (`tugas_petugas`), serta foto & deskripsi progres pengerjaan (`tugas_log`) saat Operator menyusun laporan.
4. Alur **Preview PDF → Simpan (`menunggu`) → Approval Kepala Seksi (`disetujui`) → Ekspor PDF**, dengan mekanisme pre-load gambar ke Base64 agar foto tidak pernah tercetak sebagai string URL.

---

## User Review Required

> [!IMPORTANT]
> **Keputusan Teknis Sebelum Eksekusi:**
>
> 1. **Library PDF (`package.json`):** Saat ini belum ada library PDF terpasang. Disarankan memasang **`@react-pdf/renderer`** (untuk layout tabel resmi + header/footer tanda tangan yang presisi dan rendering `<Image>` yang stabil) atau `jspdf` + `jspdf-autotable`.
> 2. **Konstanta Kelurahan & Kop Surat:** Nama kelurahan, kecamatan, kota administrasi, dan alamat kop surat akan ditaruh di `src/lib/constants.ts` (`KELURAHAN_CONFIG`). Nilai default perlu disesuaikan dengan kelurahan target.
> 3. **Fitur Peta Lama (`LaporanMap.tsx`):** `LaporanPage.tsx` saat ini menampilkan `LaporanMap`. Pada refactor ini, peta tersebut akan digantikan oleh daftar & manajemen laporan resmi (atau dipindah jika masih dibutuhkan).

---

## Arsitektur & Alur Data

```mermaid
flowchart LR
    A[Kepala Seksi: Buat/Edit Tugas] -->|sumber_informasi + foto kondisi_lapangan| B[(tugas_header + Storage)]
    C[Petugas: Log Lapangan] -->|url_foto + deskripsi| D[(tugas_log)]
    C -->|status per petugas| E[(tugas_petugas)]

    B --> F[Operator: Buat Laporan]
    D --> F
    E --> F

    F -->|Pilih tugas & foto log| G[(laporan_header & laporan_item)]
    G -->|status: menunggu| H[Kepala Seksi: Review & Approve]
    H -->|status: disetujui| I[Generator PDF]
    I -->|Pre-load URL ke Base64| J[Preview & Ekspor PDF]
```

---

## Proposed Changes

### 1. Database Schema & Supabase Storage
<!--Migrasinya gaperlu dieksekusi lewat mcp,  cukup simpan file migrationnya di backend dan akan dieksekusi manual -->
#### [NEW] Migrasi SQL Supabase (via MCP `apply_migration` / SQL Editor)

1. **Alter `tugas_header`:**

   ```sql
   CREATE TYPE kode_pekerjaan_enum AS ENUM ('1', '2', '3', '4', '5', '6');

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
   ```

2. **Create `laporan_header` & `laporan_item`:**

   ```sql
   CREATE TYPE jenis_laporan_enum AS ENUM ('harian', 'trimester');
   CREATE TYPE status_laporan_enum AS ENUM ('menunggu', 'disetujui');

   CREATE TABLE laporan_header (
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

   CREATE TABLE laporan_item (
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
   ```

3. **Storage Bucket & RLS:**
   - Buat bucket `kondisi-lapangan` (public read, authenticated upload untuk `kepala_sesi`, max file size 2 MB, allowed MIME `image/jpeg, image/png, image/webp`).
   - RLS `laporan_header` & `laporan_item`:
     - `SELECT`: role `operator` & `kepala_sesi`.
     - `INSERT` / `UPDATE` (draft/menunggu): role `operator`.
     - `UPDATE` (approval `status`, `id_kepala_seksi`, `approved_at`): role `kepala_sesi`.

---

### 2. Constants, Storage Config & TypeScript Types

#### [MODIFY] [supabase.ts](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/lib/supabase.ts)

- Tambahkan bucket `KONDISI_LAPANGAN: 'kondisi-lapangan'` dan `TANDA_TANGAN: 'tanda-tangan'` ke `STORAGE_BUCKETS`.

#### [MODIFY] [constants.ts](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/lib/constants.ts)

- Tambahkan rute laporan:

  ```ts
  LAPORAN: '/laporan',
  LAPORAN_NEW: '/laporan/baru',
  LAPORAN_DETAIL: '/laporan/:id',
  ```

- Tambahkan konstanta laporan & validasi gambar kondisi lapangan:

  ```ts
  export const MAX_KONDISI_LAPANGAN_SIZE_MB = 2;

  export const JENIS_LAPORAN = {
    HARIAN: 'harian',
    TRIMESTER: 'trimester',
  } as const;

  export const STATUS_LAPORAN = {
    MENUNGGU: 'menunggu',
    DISETUJUI: 'disetujui',
  } as const;

  export const KELURAHAN_CONFIG = {
    nama: 'Kelurahan ...',
    kecamatan: 'Kecamatan ...',
    kota: 'Kota Administrasi ...',
  } as const;
  ```

#### [MODIFY] [index.ts](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/types/index.ts)

- Perbarui `TugasHeader` dan `TugasFormData`:

  ```ts
  // Di TugasHeader
  sumber_informasi?: string | null;
  kondisi_lapangan_url?: string | null;

  // Di TugasFormData
  sumber_informasi?: string;
  kondisi_lapangan_url?: string | null;
  kondisi_lapangan_file?: File | null;
  ```

- Tambahkan tipe laporan:

  ```ts
  export type JenisLaporan = 'harian' | 'trimester';
  export type StatusLaporan = 'menunggu' | 'disetujui';

  export interface LaporanHeader {
    id: string;
    jenis_laporan: JenisLaporan;
    kelurahan: string;
    tanggal_laporan: string;
    periode_akhir?: string | null;
    status: StatusLaporan;
    id_operator: string;
    id_kepala_seksi?: string | null;
    approved_at?: string | null;
    created_at: string;
    operator?: MasterPetugas;
    kepala_seksi?: MasterPetugas | null;
    items?: LaporanItem[];
  }

  export interface LaporanItem {
    id: string;
    id_laporan: string;
    id_tugas: string;
    id_tugas_log?: string | null;
    nomor_urut: number;
    foto_proses_url: string[] | null;
    keterangan?: string | null;
    created_at: string;
    tugas?: TugasHeader & { all_petugas?: MasterPetugas[] };
    tugas_log?: TugasLog | null;
  }
  ```

---

### 3. Modul Tugas (Input Sumber Informasi & Kondisi Lapangan)

#### [NEW] `src/components/features/tugas/SingleImagePicker.tsx`

- Komponen upload 1 gambar untuk `kondisi_lapangan`:
  - Validasi `file.type.startsWith('image/')` dan `file.size <= 2 * 1024 * 1024` (2 MB); jika melebihi 2 MB tampilkan pesan error via prop `error` atau `useToast` (`variant: 'destructive'`).
  - Mendukung `existingUrl` (untuk halaman `TugasEditPage`) + tombol hapus/ganti gambar.
  - Preview gambar responsif (`aspect-video` / thumbnail) dan ramah sentuhan untuk mobile.

#### [NEW] `src/lib/image-collage.ts`

- Helper **Auto-Collage** menggunakan HTML5 `<canvas>` (`createImageBitmap` + `canvas.toBlob`, format JPEG):
  - 1 foto → pass-through.
  - 2 foto → split 2 kolom kiri–kanan dengan center-crop (`cover`).
  - 3 foto → 1 foto besar di kiri + 2 foto ditumpuk di kanan.
  - Hasil `Blob` dikompres menggunakan `browser-image-compression` sebelum di-upload.

#### [MODIFY] [useTugasMutation.ts](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/hooks/useTugasMutation.ts)

- Pada `useSubmitTugasLog`: gabungkan `data.url_foto` (jika >1 foto) menjadi **1 file kolase** via `createImageCollage`, lalu upload 1 file tersebut ke `STORAGE_BUCKETS.FOTO_TUGAS` (sehingga 1 log = 1 gambar kolase).
- Pada `useCreateTugas`:
  1. Insert `tugas_header` (termasuk `kode` dan `sumber_informasi`).
  2. Jika `data.kondisi_lapangan_file` ada, upload ke `STORAGE_BUCKETS.KONDISI_LAPANGAN` dengan path `${result.id}/${Date.now()}-${cleanName}`, ambil `publicUrl`, lalu update `kondisi_lapangan_url` pada `tugas_header`.
- Pada `useUpdateTugas`:
  - Jika ada file baru, upload ke `STORAGE_BUCKETS.KONDISI_LAPANGAN` dan update `kondisi_lapangan_url`.
  - Jika gambar dihapus (`kondisi_lapangan_url === null`), set `kondisi_lapangan_url: null`.

#### [MODIFY] [TugasNewPage.tsx](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/pages/TugasNewPage.tsx) & [TugasEditPage.tsx](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/pages/TugasEditPage.tsx)

- Tambah field `kode` (`Select` enum `1`–`6`: Jalan, Saluran, Taman, Penerangan Jalan Umum, Kebersihan, Pengangkutan Sampah) ke schema `zod` dan form.
- Tambah field `sumber_informasi` (`<Input>` teks biasa) ke schema `zod` dan form.
- Tambah state/field `kondisi_lapangan_file` & `kondisi_lapangan_url` menggunakan `SingleImagePicker`.

---

### 4. Data Fetching & Mutation Hooks Laporan

#### [MODIFY] [useLaporan.ts](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/hooks/useLaporan.ts)

Refactor total hook menjadi operasi CRUD & query laporan resmi:

1. `useLaporanList(filters?: { jenis?: JenisLaporan; status?: StatusLaporan })`:
   - Query `laporan_header` + join `operator:master_petugas!id_operator(id, nama_phl)` + `kepala_seksi:master_petugas!id_kepala_seksi(id, nama_phl)` + `laporan_item(count)`.
2. `useLaporanDetail(laporanId: string)`:
   - Query `laporan_header` + `laporan_item` (urut `nomor_urut` asc) + join `tugas_header(*)` + `tugas_petugas(petugas:master_petugas(id, nama_phl))` + `tugas_log(*)`.
3. `useTugasKandidatLaporan(params)`:
   - Untuk **Harian**: filter `tugas_header.tanggal_tugas = tanggal` dan `tugas_header.kode = kode`.
   - Untuk **Trimester**: filter `tanggal_tugas >= periode_awal` dan `<= periode_akhir` serta `tugas_header.kode = kode`, diurutkan `tanggal_tugas` ASC.
   - Sekaligus fetch `tugas_log` (untuk pilihan `url_foto` & autofill `deskripsi`) dan `tugas_petugas` (untuk nama multi-petugas).
4. `useCreateLaporan()`:
   - Insert ke `laporan_header` (`status: 'menunggu'`) lalu batch insert ke `laporan_item`.
   - Invalidate query `['laporan']` dan tampilkan feedback via `useToast`.
5. `useApproveLaporan()`:
   - Update `laporan_header` (`status: 'disetujui'`, `id_kepala_seksi`, `approved_at: new Date().toISOString()`).
   - Invalidate query `['laporan']` & `['laporan', 'detail', id]`.

---

### 5. PDF Generator & Pencegahan URL Tercetak sebagai Teks

#### [NEW] `src/lib/laporan-pdf.ts`

1. **Image Pre-loader (`fetchImageAsDataUrl`):**

   ```ts
   export async function fetchImageAsDataUrl(url: string | null | undefined): Promise<string | null> {
     if (!url) return null;
     try {
       const res = await fetch(url, { mode: 'cors' });
       if (!res.ok) return null;
       const blob = await res.blob();
       if (!blob.type.startsWith('image/')) return null;
       return await new Promise((resolve) => {
         const reader = new FileReader();
         reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
         reader.onerror = () => resolve(null);
         reader.readAsDataURL(blob);
       });
     } catch {
       return null;
     }
   }
   ```

   - Jika fetch gagal, kembalikan `null` — **jangan pernah** mengembalikan string URL mentah ke sel tabel PDF.
   - Karena `foto_proses_url` sudah berupa **1 gambar kolase** (dari log `Finished`), pre-load cukup memproses 1 URL untuk `kondisi_lapangan_url` dan 1 URL untuk `foto_proses_url` per baris.
   - Normalisasi `foto_proses_url` (`string | string[] | null` → `string[]`) sebelum di-preload.
   - Pre-load juga `tugas_header.kondisi_lapangan_url` sebelum merender dokumen PDF.
2. **Template PDF (`@react-pdf/renderer`) sesuai `form_laporan_pengerjaan.pdf`:**
   - Pre-load seluruh gambar ke Base64 Data URL sebelum render: `kondisi_lapangan_url`, `foto_proses_url` (kolase), `operator.ttd_url`, dan `kepala_seksi.ttd_url` (jika `status === 'disetujui'`).
   - Komponen `<LaporanPdfDocument>` dengan mode `'harian'` (Format 1) dan `'trimester'` (Format 2):
     - **Header Dokumen:** Label kanan atas (`FORMAT 1` / `FORMAT 2`), judul resmi (*LAPORAN HARIAN...* / *LAPORAN 3 (TIGA) BULANAN...*), daftar `Kode : (1 : Jalan, 2 : Saluran, 3 : Taman, 4 : Penerangan Jalan Umum, 5 : Kebersihan, 6 : Pengangkutan Sampah)` dengan penanda kode aktif, serta blok identitas (`Kelurahan`, `Hari`, `Tanggal` untuk Format 1; `Kelurahan`, `Bulan` untuk Format 2).
     - **Tabel 7 Kolom:**
       - Format 1: `NO`, `SUMBER INFORMASI`, `KONDISI LAPANGAN`, `PENANGANAN (PEKERJAAN PPSU TINGKAT KELURAHAN)`, `LOKASI`, `PROSES PEKERJAAN`, `KETERANGAN`.
       - Format 2: `NO`, `HARI`, `TANGGAL`, `PENANGANAN (PEKERJAAN PPSU TINGKAT KELURAHAN)`, `LOKASI`, `PROSES PEKERJAAN`, `KETERANGAN`.
       - Sel foto menggunakan `<Image src={dataUrl} />` dengan `objectFit: 'cover'` dan fallback `<Text>-</Text>` bila `null`.
     - **Blok Tanda Tangan 3 Pihak:**
       - **Kiri (`Koordinator Lapangan,`):** Terisi otomatis saat `status === 'disetujui'` oleh Kepala Seksi — merender `<Image src={ttdKepalaSeksiDataUrl} />`, nama Kepala Seksi (`kepala_seksi.nama_phl`), dan `NIP. {kepala_seksi.nip}`. Saat status masih `menunggu`, tampilkan ruang kosong.
       - **Kanan (`Ketua Kelompok,`):** Terisi otomatis saat Operator membuat laporan — merender `<Image src={ttdOperatorDataUrl} />` dan nama Operator (`operator.nama_phl`).
       - **Tengah Bawah (`Mengetahui / Lurah`):** Mengambil `nama_lurah` dan `nip_lurah` dari `laporan_template_config` tanpa gambar tanda tangan (ruang kosong untuk tanda tangan basah).
     - **Catatan Kaki (`Keterangan:`):** Daftar bernomor `1.` s.d. `6.` sesuai `form_laporan_pengerjaan.pdf`.
   - Helper `generateLaporanPdfBlob(laporan, templateConfig)` untuk menghasilkan `Blob` / `URL.createObjectURL(blob)` yang dipakai oleh modal preview (`<iframe>`) dan tombol download PDF.

---

### 6. Halaman & Komponen UI Laporan

#### [NEW] `src/components/features/laporan/LaporanPdfPreviewModal.tsx`

- Modal (`Dialog`) menampilkan preview PDF di dalam `<iframe>` (responsive mobile & desktop) + tombol "Unduh PDF".

#### [NEW] `src/components/features/laporan/TugasLaporanItemCard.tsx`

- Kartu pemilihan tugas saat Operator membuat laporan (mengacu pada [`wireframe_laporan_final.excalidraw`](./references/wireframe_laporan_final.excalidraw)):
  - Checkbox pilih tugas (auto-isi foto `Finished` terbaru & keterangan default saat dicentang).
  - Menampilkan `judul_tugas`, `alamat`, daftar petugas, `sumber_informasi` (read-only), dan thumbnail `kondisi_lapangan_url` (read-only, untuk harian).
  - **Desktop (Alternatif 1 — Inline Accordion):** Card expand ke bawah saat dicentang, menampilkan pemilih foto log `Finished`, quick-pick chip keterangan per petugas (serta tombol "Gabungkan Semua"), dan `<Textarea>` **Keterangan**.
  - **Mobile (Alternatif 3 — Bottom Sheet):** Card tetap ringkas di list utama dengan badge status/jumlah foto `Finished` + tombol atur yang membuka **Bottom Sheet** (`Dialog`/`Sheet` dari bawah) untuk memilih foto `Finished` dan chip keterangan tanpa pindah halaman.

#### [MODIFY] [LaporanPage.tsx](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/pages/LaporanPage.tsx)

- Daftar laporan (`laporan_header`) dengan filter Jenis (`Semua`, `Harian`, `Trimester`) & Status (`Menunggu`, `Disetujui`).
- Tombol "Buat Laporan Harian" & "Buat Laporan 3 Bulanan" dibungkus `<RoleGate roles={[ROLE_CODES.OPERATOR]}>`.
- Tabel/kartu daftar laporan dengan icon-only action buttons yang dibungkus `<Tooltip>` (Lihat/Preview, Setujui, Ekspor PDF) sesuai pedoman `AGENTS.md`.

#### [NEW] `src/pages/LaporanNewPage.tsx`

- Halaman pembuatan laporan (mendukung query `?jenis=harian` atau `?jenis=trimester`) mengacu pada [`wireframe_laporan_final.excalidraw`](./references/wireframe_laporan_final.excalidraw):
  - **Header Filter (Desktop & Mobile — Alternatif 1):** Select `Kode` (`1`–`6`), `Tipe` (`Harian` / `Trimester`), dan `Tanggal` (date picker Harian) atau `Periode` (month-range + Tahun picker Trimester).
  - Daftar `TugasLaporanItemCard` (Desktop: Inline Accordion; Mobile: ringkas + Bottom Sheet detail).
  - Tombol "Preview PDF" → buka `LaporanPdfPreviewModal` sebelum menyimpan.
  - Tombol "Simpan Laporan" → simpan dengan status `menunggu`.

#### [NEW] `src/pages/LaporanDetailPage.tsx`

- Menampilkan detail laporan, tabel item, status approval, tombol "Preview & Ekspor PDF", serta tombol "Setujui Laporan" khusus `<RoleGate roles={[ROLE_CODES.KEPALA_SESI]}>` (saat status masih `menunggu`).

#### [NEW] `src/pages/LaporanConfigPage.tsx`

- Halaman **Konfigurasi Template Laporan** (`/laporan/konfigurasi`, akses `OPERATOR` & `KEPALA_SESI`):
  - **Section 1 — Tanda Tangan Saya (`master_petugas.ttd_url`):**
    - Menampilkan preview tanda tangan saat ini (jika sudah ada).
    - Input upload gambar tanda tangan (PNG/JPG, maks. 1 MB) atau kanvas tanda tangan, di-upload ke `STORAGE_BUCKETS.TANDA_TANGAN` (`${user.id}/ttd-${Date.now()}.png`), lalu update `master_petugas.ttd_url`.
    - Dipakai otomatis sebagai tanda tangan **Ketua Kelompok** (jika user adalah Operator pembuat laporan) atau **Koordinator Lapangan** (jika user adalah Kepala Seksi yang menyetujui laporan).
  - **Section 2 — Data Lurah (`laporan_template_config`):**
    - Form `Nama Lurah` dan `NIP Lurah` (tanpa tanda tangan, karena tanda tangan basah).
    - Simpan/upsert ke tabel `laporan_template_config`.

#### [MODIFY] [index.tsx](file:///C:/Users/openl/gdamar/e-kinerja/frontend/src/routes/index.tsx)

- Proteksi `/laporan`, `/laporan/:id`, dan `/laporan/konfigurasi` dengan `RoleGate([ROLE_CODES.OPERATOR, ROLE_CODES.KEPALA_SESI])`.
- Proteksi `/laporan/baru` dengan `RoleGate([ROLE_CODES.OPERATOR])`.

---

## Verification Plan

### Automated Checks

```bash
bun run typecheck
bun run lint
bun run build
```

- Jika tersedia E2E test Playwright, tambahkan/jalankan `npx playwright test` untuk alur form tugas & laporan.

### Manual Verification

1. **Form Tugas (`KEPALA_SESI`):**
   - Buat tugas baru dengan mengisi `sumber_informasi` dan mengunggah foto `kondisi_lapangan` (< 2 MB).
   - Uji validasi gagal jika ukuran file ≥ 2 MB atau non-gambar (harus muncul Toast `destructive`, tanpa `alert()`).
   - Edit tugas dan pastikan foto `kondisi_lapangan` sebelumnya tampil dan dapat diganti/dihapus.
2. **Pembuatan Laporan (`OPERATOR`):**
   - Buat Laporan Harian: pilih tanggal → pastikan `sumber_informasi` & `kondisi_lapangan_url` otomatis muncul, pilih foto `tugas_log.url_foto`, cek autofill `keterangan` dari `tugas_log.deskripsi`.
   - Buat Laporan 3 Bulanan: pilih rentang bulan → pastikan kolom Sumber Informasi & Kondisi Lapangan tidak muncul di tabel Format 2.
   - Klik **Preview PDF** → pastikan seluruh foto dirender sebagai gambar (bukan teks URL) dan multi-petugas digabung dengan koma.
3. **Approval & Ekspor (`KEPALA_SESI` & `OPERATOR`):**
   - Login sebagai `KEPALA_SESI` → buka laporan berstatus `menunggu` → klik **Setujui**.
   - Ekspor PDF → pastikan status menjadi `disetujui` dan nama Kepala Seksi terisi di bagian tanda tangan **Koordinator Lapangan**.
