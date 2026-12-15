// Database types matching Supabase schema

export type JenisKelamin = 'L' | 'P';
export type TahapanTugas = 'Sebelum pengerjaan' | 'Dalam pengerjaan' | 'Setelah pengerjaan';
export type StatusTugas = 'Menunggu' | 'Proses' | 'Selesai';
export type JenisCuti = 'Tahunan' | 'Sakit' | 'Alasan Penting';
export type StatusApproval = 'Menunggu' | 'Disetujui' | 'Ditangguhkan' | 'Tidak Disetujui';
export type RoleCode = 'petugas' | 'operator' | 'kepala_sesi';

export interface Role {
  id: number;
  nama_role: string;
  role_code: RoleCode;
}

export interface MasterPetugas {
  id: string;
  id_phl: string;
  nama_phl: string;
  jenis_kelamin: JenisKelamin;
  nik: string;
  alamat: string;
  no_telp: string;
  email: string;
  role_id: number;
  status_aktif: boolean;
  deleted_at?: string | null;
  ttd_url?: string | null;
  role?: Role;
}

export interface TugasHeader {
  id: string;
  id_petugas: string;
  judul_tugas: string;
  alamat: string;
  latitude?: number | null;
  longitude?: number | null;
  tanggal_tugas: string;
  status_tugas: StatusTugas;
  kode?: KodePekerjaan | null;
  sumber_informasi?: string | null;
  kondisi_lapangan_url?: string | null;
  deleted_at?: string | null;
  created_at: string;
  petugas?: Pick<MasterPetugas, 'id' | 'nama_phl'>;
  logs?: TugasLog[];
  individual_status?: StatusTugas;
}

export interface PetugasWithStatus extends MasterPetugas {
  status_tugas?: StatusTugas;
}

export interface TugasLog {
  id: string;
  id_tugas: string;
  id_petugas?: string;
  tahapan: TahapanTugas;
  latitude: number;
  longitude: number;
  deskripsi: string;
  url_foto: string | string[];
  created_at: string;
  petugas?: Pick<MasterPetugas, 'id' | 'nama_phl'>;
}

export interface Cuti {
  id: string;
  id_petugas: string;
  jenis_cuti: JenisCuti;
  tgl_mulai: string;
  tgl_selesai: string;
  alasan: string;
  lampiran_url: string | null;
  status_approval: StatusApproval;
  approved_by: string | null;
  catatan_operator: string | null;
  created_at: string;
  updated_at: string;
  petugas?: MasterPetugas;
}

export interface Penilaian {
  id: string;
  id_petugas: string;
  id_operator: string;
  periode_bulan: number;
  periode_tahun: number;
  skor_displin_kehadiran: number;
  skor_tanggung_jawab: number;
  skor_kepatuhan: number;
  total_nilai: number;
  catatan: string;
  created_at: string;
  petugas?: MasterPetugas;
  operator?: MasterPetugas;
}

export type StatusBanding = 'Menunggu' | 'Disetujui' | 'Ditangguhkan' | 'Ditolak';

export interface PenilaianBanding {
  id: string;
  id_penilaian: string;
  catatan_petugas: string;
  catatan_operator?: string | null;
  lampiran_url?: string | null;
  status: StatusBanding;
  created_at: string;
  reviewed_at?: string | null;
  penilaian?: Penilaian;
}

export interface PenilaianDetail extends Penilaian {
  banding?: PenilaianBanding[];
}

export interface PenilaianBandingFormData {
  catatan_petugas: string;
  lampiran?: File;
}

// API Response types
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

// Auth types
export interface User {
  id: string;
  email: string;
  profile: MasterPetugas | null;
}

// Form types
export interface TugasFormData {
  id_petugas: string;
  judul_tugas: string;
  alamat: string;
  latitude?: number | null;
  longitude?: number | null;
  tanggal_tugas: string;
}

export interface TugasLogFormData {
  tahapan: TahapanTugas;
  deskripsi: string;
  url_foto: File[];
}

export interface CutiFormData {
  jenis_cuti: JenisCuti;
  tgl_mulai: string;
  tgl_selesai: string;
  alasan: string;
  lampiran?: File;
}

export interface PenilaianFormData {
  id_petugas: string;
  periode_bulan: number;
  periode_tahun: number;
  skor_displin_kehadiran: number;
  skor_tanggung_jawab: number;
  skor_kepatuhan: number;
  catatan: string;
}

export type KodePekerjaan = '1' | '2' | '3' | '4' | '5' | '6';
export type JenisLaporan = 'harian' | 'trimester';
export type StatusLaporan = 'menunggu' | 'disetujui';

export interface LaporanTemplateConfig {
  id: string;
  kelurahan?: string | null;
  nama_lurah: string;
  nip_lurah: string;
  updated_by?: string | null;
  updated_at: string;
}

export interface LaporanItem {
  id: string;
  id_laporan: string;
  id_tugas: string;
  id_tugas_log?: string | null;
  nomor_urut: number;
  foto_proses_url: string[] | string | null;
  keterangan?: string | null;
  created_at: string;
  tugas?: TugasHeader & {
    tugas_petugas?: Array<{
      petugas?: Pick<MasterPetugas, 'id' | 'nama_phl'> | null;
    }>;
  };
}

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
  deleted_at?: string | null;
  created_at: string;
  operator?: Pick<MasterPetugas, 'id' | 'nama_phl' | 'ttd_url'>;
  kepala_seksi?: Pick<MasterPetugas, 'id' | 'nama_phl' | 'nik' | 'ttd_url'> | null;
  items?: LaporanItem[];
  laporan_item?: Array<{ count: number }>;
}
