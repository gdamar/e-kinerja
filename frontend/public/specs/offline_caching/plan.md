# Rencana Eksekusi: Offline Caching Tugas

## Tujuan

Menerapkan offline read-only untuk halaman daftar tugas sebagai halaman utama, seluruh tugas yang ditugaskan kepada Petugas aktif tanpa batasan tanggal, serta detail dan log progres yang sudah pernah dimuat, sesuai `spec.md`. Tahap pertama memprioritaskan aplikasi tetap merender state penjelasan ketika konfigurasi/backend Supabase tidak tersedia, bukan berhenti dengan layar putih.

## Prinsip implementasi

- Implementasi bertahap; tiap tahap divalidasi sebelum tahap berikutnya.
- Tidak menambah dependency, backend, Edge Function, layanan berbayar, atau migrasi database.
- Tidak menyimpan seluruh respons Supabase. Data cache dibatasi ke field yang dirender dan akun Petugas aktif, tanpa batasan tanggal tugas.
- Offline hanya untuk membaca cache yang pernah dimuat online; submit log tetap memerlukan koneksi.
- Mempertahankan perilaku online dan PWA yang sudah ada.

## Tahapan

### 1. Menangani konfigurasi dan kegagalan bootstrap — prioritas pertama

**Status:** Complete

- Pisahkan validasi konfigurasi Supabase dari modul yang menginisialisasi client.
- Muat aplikasi dan tampilkan halaman login meskipun konfigurasi Supabase kosong/invalid; jangan membuat client sebelum konfigurasi valid.
- Jika login dicoba tanpa konfigurasi atau server tidak terjangkau, tampilkan pesan inline: “Tidak dapat menjangkau server. Coba lagi beberapa saat.”
- Pasang `ErrorBoundary` di root sebagai perlindungan tambahan untuk error render, bukan sebagai pengganti validasi bootstrap.
- Bedakan kredensial salah dari server yang tidak terjangkau; jangan mengubah error menjadi sukses-shaped empty state.

**Validasi tahap:** Chromium mengonfirmasi env kosong tetap menampilkan halaman login dan submit menampilkan pesan server tidak terjangkau. Endpoint Supabase yang sengaja dibuat tidak dapat dijangkau memberi pesan yang sama; kredensial salah tetap memiliki pesan terpisah.

### 2. Menambahkan penyimpanan cache lokal

**Status:** Complete

- Buat repository IndexedDB browser-native dengan schema/version yang jelas.
- Batasi record dengan identitas Petugas; simpan hanya field tugas/log yang diperlukan untuk halaman daftar/detail.
- Simpan foto yang berhasil dimuat secara lazy di cache lokal terpisah, tetap dalam cakupan akun Petugas.
- Sediakan operasi baca/tulis, penggantian cache setelah fetch sukses, serta pembersihan saat logout dan pergantian akun.
- Tangani kegagalan kuota/storage secara eksplisit tanpa menggagalkan tampilan data online.

**Validasi tahap:** schema IndexedDB mencakup cache daftar/detail/foto/profil Petugas; record dipisahkan berdasarkan akun. Cache date-scoped lama dihapus saat upgrade, sementara cache baru dipertahankan lintas tanggal dan dapat dibersihkan seluruhnya saat logout. Build production lolos. Belum ada runner unit test repository di proyek.

### 3. Mengintegrasikan daftar dan detail tugas dengan cache

**Status:** Complete

- Integrasikan repository ke `useTugasList` dan `useTugasDetail` untuk Petugas saja, tanpa membatasi tanggal tugas.
- Pertahankan layout utama (`BottomNav` dan `Sidebar`) saat offline dan biarkan pengguna tetap berada di halaman aktif ketika koneksi terputus (tanpa auto-redirect ke `/tugas`). Cegah perpindahan ke route non-tugas melalui navigasi dengan menampilkan peringatan bahwa koneksi internet diperlukan, serta tampilkan state peringatan dengan tombol menuju `/tugas` jika route non-tugas dibuka langsung saat cold-boot offline.
- Online: tampilkan data server; setelah fetch berhasil, perbarui IndexedDB.
- Ambil dan cache seluruh daftar tugas Petugas agar filter status/pencarian diterapkan pada data lengkap, bukan menyimpan hasil filter saja.
- Offline/kegagalan jaringan: gunakan cache lokal. Tampilkan error server/schema/authorization secara eksplisit, tidak diperlakukan sebagai offline.
- Pastikan query dapat berjalan saat browser offline agar query function tetap dapat membaca IndexedDB; atur `networkMode`/retry khusus query ini, bukan secara global.
- Perbarui data saat halaman dibuka, koneksi pulih, atau aplikasi kembali fokus; tanpa polling berkala.
- Data kosong yang sah dibedakan dari cache yang belum pernah dibuat dan kegagalan mengambil data.

**Validasi tahap:** hook daftar/detail mendukung cache seluruh tugas Petugas dan fallback hanya pada kondisi offline/network; error backend lain tetap error. Query tugas Petugas langsung stale untuk refetch saat fokus/koneksi pulih. Smoke test Chromium dengan Supabase dimock berhasil memuat data online, reload setelah backend terputus, membaca cache detail/log, dan membatasi route offline.

### 4. Menangani UI offline, foto, dan form progres

**Status:** Complete

- Tambahkan penanda offline/cache di daftar dan detail tugas serta state cache belum tersedia.
- Sajikan foto dari cache jika tersedia; jika tidak, pertahankan informasi log dan tampilkan placeholder/status foto offline.
- Blokir pengiriman form `TugasLogForm` ketika offline dan berikan pesan bahwa koneksi diperlukan.
- Pastikan halaman di luar daftar/detail tugas tidak memperoleh dukungan offline di luar shell/aset statis.

**Validasi tahap:** UI menandai data offline/cache, cache miss ditampilkan sebagai state tersendiri, foto cache miss memiliki placeholder, dan submit log dicegah saat offline. Smoke test Chromium mengonfirmasi mode terbatas dan render cache; uji foto/form serta Chrome Android masih menunggu.

### 5. Mempersempit strategi service worker dan lifecycle cache

**Status:** Complete

- Tinjau aturan Workbox di `vite.config.ts`; hapus/persempit `NetworkFirst` yang mencakup semua `*.supabase.co`, khususnya respons API terautentikasi.
- Pertahankan caching app shell/aset yang diperlukan untuk membuka aplikasi.
- Pertahankan cache lintas pergantian tanggal; jangan menghapus tugas/detail/foto hanya karena tanggal berubah.
- Hapus cache dan foto akun saat logout/pergantian akun; cache tidak boleh ditampilkan jika sesi/identitas aktif tidak dapat diverifikasi.

**Validasi tahap:** aturan runtime cache luas untuk `*.supabase.co` dihapus; cache dipisahkan per Petugas, dipertahankan lintas tanggal, dan dibersihkan saat logout/account switch. Sesi lokal ter-cache tetap mempertahankan layout navigasi dan menahan perpindahan ke route non-tugas dengan peringatan offline. Pengujian lifecycle browser masih menunggu.

### 6. Validasi akhir dan dokumentasi

**Status:** In progress

- Jalankan typecheck, lint, build, tes terarah, dan tes UI/e2e yang tersedia. Typecheck masih gagal pada error pre-existing di `LocationPicker.tsx` dan GPS refresh `TugasLogForm.tsx`; lint belum bisa dijalankan karena konfigurasi ESLint tidak tersedia.
- Uji manual Chrome Android: buka daftar online untuk cache seluruh tugas, aktifkan airplane mode, reload daftar/detail, pulihkan koneksi, logout, ganti akun, dan pastikan cache tetap tersedia lintas tanggal.
- Verifikasi project Supabase kosong/tidak terjangkau tetap menghasilkan pesan operasional yang jelas.
- Perbarui status tahapan dan catat batasan atau issue yang tersisa.

**Hasil sementara:** `bun x vite build` berhasil. Smoke test Chromium mengonfirmasi cache detail/log terbaca setelah request backend gagal dan route non-tugas diarahkan ke daftar tugas. Uji airplane mode/service worker di Chrome Android belum dilakukan.

## Urutan dependensi

Tahap 1 harus selesai sebelum integrasi offline karena error bootstrap mencegah aplikasi merender. Tahap 2 mendahului tahap 3. Tahap 4 dan 5 dapat dikembangkan setelah kontrak repository dan integrasi query tahap 2–3 disepakati. Tahap 6 memverifikasi seluruh perubahan.

## Di luar cakupan

- Membuat/mengirim log saat offline, draft, background sync, dan conflict resolution.
- Menjamin daftar tugas tersedia offline tanpa pernah dimuat online, atau detail/log/foto tersedia tanpa pernah dibuka online.
- Push notification, inbox notifikasi, Realtime, backend job, atau perubahan schema Supabase.
