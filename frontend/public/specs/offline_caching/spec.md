# Spesifikasi Offline Caching Tugas

## Status

Spesifikasi MVP hasil interview kebutuhan dan batas teknis. Implementasi MVP sedang berlangsung; lihat `plan.md` untuk tahapan dan status validasi.

## Tujuan

Memungkinkan Petugas mengakses halaman daftar tugas (`/tugas`) beserta detail dan log progres yang sudah pernah dimuat saat offline, tanpa memaksa pengalihan halaman ketika perangkat mendadak offline. Cakupan tugas tidak dibatasi tanggal. Fitur ini menjadi demonstrasi kemampuan PWA/offline yang realistis untuk lingkup tugas akhir, bukan sistem offline-first penuh.

## Batas MVP

- Hanya mendukung **baca data yang sudah pernah berhasil dimuat saat online**.
- Cakupan halaman offline tetap terbatas pada daftar tugas (`/tugas`) dan detail tugas (`/tugas/:id`).
- Saat perangkat offline, **pengguna tetap berada di halaman aktif** (tidak otomatis dialihkan ke `/tugas`) dan navigasi utama (`BottomNav` / `Sidebar`) tetap tampil.
- Jika pengguna mencoba mengakses halaman lain di luar cakupan offline saat perangkat offline, sistem menahan navigasi dan menampilkan **peringatan (warning)** bahwa halaman tersebut memerlukan koneksi internet. Jika pengguna membuka langsung URL non-tugas saat cold-boot offline, tampilkan state peringatan dengan tombol menuju `/tugas`.
- Daftar offline mencakup semua tugas yang ditugaskan kepada Petugas aktif, tanpa batasan tanggal tugas.
- Detail tugas dan log progres tersedia offline jika detail tersebut pernah berhasil dimuat online.
- Simpan hanya detail, log progres, dan foto yang memang dapat dilihat oleh pengguna sesuai akses aplikasi saat ini.
- Tidak mendukung pembuatan, perubahan, antrean, atau sinkronisasi log progres offline.
- Tidak menambah backend, Edge Function, layanan/provider berbayar, maupun dependency baru.
- Target platform: Chrome Android, baik melalui browser maupun PWA yang terpasang.

## Data yang disimpan

- Hanya field yang diperlukan untuk merender detail tugas dan log; jangan menyimpan seluruh respons API atau field yang tidak ditampilkan.
- Log progres terkait tugas dalam cakupan, dengan field yang terlihat di halaman, seperti tahap, deskripsi, waktu, status, dan informasi petugas yang memang ditampilkan.
- Foto bukti log dicache secara lazy hanya ketika berhasil dimuat/dibuka saat online. Tidak perlu mengunduh semua foto terlebih dahulu.
- Jika satu foto gagal dicache, log tetap dapat dibaca dan UI menandai bahwa foto tersebut belum tersedia offline.
- Jangan melakukan caching menyeluruh terhadap respons endpoint Supabase atau respons terautentikasi lintas fitur.

## Siklus cache dan koneksi

- Cache hanya dapat diisi/diperbarui saat data berhasil diambil dari server ketika online.
- Saat online, tampilkan data terbaru dari server. Setelah fetch sukses, perbarui cache lokal.
- Saat offline atau request gagal karena koneksi, gunakan cache lokal untuk halaman yang termasuk scope.
- Cache daftar diperbarui setelah seluruh daftar tugas berhasil diambil dari server. Detail/log/foto diperbarui ketika detail dibuka dan foto berhasil dimuat. Cache diperbarui saat koneksi pulih atau aplikasi kembali fokus. **Tidak ada polling berkala.**
- Tampilkan penanda offline saat data berasal dari cache. Data cache dapat kedaluwarsa atau berbeda dari data server, misalnya jika tugas berubah ketika perangkat offline.
- Jika cache belum tersedia, tampilkan state yang menjelaskan bahwa halaman perlu dibuka online terlebih dahulu untuk menyiapkan data offline.
- Cache tugas, detail, foto, dan profil Petugas tidak kedaluwarsa saat tanggal berganti. Cache diperbarui ketika data berhasil dimuat online dan dihapus saat logout/pergantian akun atau dibersihkan oleh browser.

## Akses dan privasi

- Simpan data terstruktur menggunakan IndexedDB browser-native, dengan pemisahan yang jelas berdasarkan identitas Petugas.
- Cache hanya dapat ditampilkan jika sesi lokal untuk akun yang sama masih tersedia dan identitas akun dapat dipastikan. Profil Petugas yang sudah dicache tidak kedaluwarsa hanya karena tanggal berganti. Login offline baru tetap tidak didukung.
- Hapus data tugas, log, dan foto dari akun saat pengguna logout atau berganti akun.
- Jika pengguna logout, akun tidak dapat diverifikasi, atau cache bukan milik akun aktif, jangan tampilkan data cache.
- Berlakukan batas cakupan dan pemeriksaan otorisasi aplikasi yang sama seperti saat online; IndexedDB bukan sumber otorisasi baru.

## Perilaku form progres

- Form pelaporan tahapan tetap memerlukan koneksi.
- Saat offline, nonaktifkan aksi submit atau cegah pengiriman dan tampilkan pesan bahwa koneksi diperlukan.
- Jangan menyimpan draft lokal, membuat log offline, atau mengirim otomatis setelah koneksi pulih.

## Pendekatan teknis

- Gunakan IndexedDB browser-native untuk record tugas/log dengan cache key yang dibatasi ke akun Petugas, bukan tanggal.
- Cache file gambar yang berhasil dimuat secara terpisah dari record terstruktur; foto dicache secara lazy saat berhasil dimuat.
- Pertahankan PWA/service worker yang ada untuk shell dan aset statis; gunakan strategi selektif untuk fallback data melalui repository/cache aplikasi.
- Jangan menambahkan aturan runtime cache Workbox yang luas untuk URL `*.supabase.co`; respons API terautentikasi ditangani melalui repository/cache aplikasi agar tidak terbagi lintas halaman atau pengguna.
- Tidak perlu Realtime, background sync, outbox, migrasi database, atau server-side job untuk MVP ini.

## Kriteria penerimaan

1. Petugas membuka daftar tugas saat online; seluruh tugas yang ditugaskan kepadanya disimpan untuk akun tersebut, termasuk tugas dari tanggal lain.
2. Setelah jaringan dimatikan dan halaman detail dibuka ulang, detail tugas dan log yang sudah dicache dapat dibaca serta UI menampilkan penanda offline.
3. Foto yang pernah berhasil dimuat online dapat dibuka offline; foto yang belum tercache memiliki penanda dan tidak membuat seluruh log gagal ditampilkan.
4. Daftar offline tetap menampilkan tugas lintas tanggal dari cache terbaru. Detail/log yang belum pernah dimuat online tidak muncul sebagai data offline; UI memberi pesan yang sesuai.
5. Saat koneksi pulih, fetch server berikutnya menggantikan cache lama. Tidak ada polling berkala.
6. Submit log saat offline tidak membuat draft/log lokal dan memberi tahu pengguna bahwa koneksi diperlukan.
7. Cache tetap tersedia setelah tanggal berganti dan hanya dibersihkan saat logout/pergantian akun atau dibersihkan oleh browser.
8. Logout atau pergantian akun menghapus cache akun sebelumnya; akun lain tidak dapat melihat cache tersebut.
9. Pengujian dilakukan pada Chrome Android dalam keadaan online, offline (misalnya airplane mode), koneksi pulih, logout, pergantian akun, dan lintas tanggal.

## Batasan yang diketahui

- Daftar cache mencakup seluruh tugas yang ditugaskan setelah daftar berhasil dimuat online. Detail, log, dan foto hanya tersedia offline jika sempat dimuat/dibuka online.
- Jika sesi lokal tidak tersedia atau akun tidak dapat diidentifikasi, data cache tidak ditampilkan. Autentikasi/login baru tetap membutuhkan koneksi.
- Perubahan data yang dibuat pengguna lain saat perangkat offline baru terlihat setelah koneksi pulih dan data berhasil diambil ulang.
- Foto yang belum berhasil dimuat/dicache saat online tidak dijamin tersedia offline.
- Tidak ada sinkronisasi penulisan offline maupun penyelesaian konflik data.
