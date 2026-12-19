-- CreateEnum
CREATE TYPE "jenis_kelamin" AS ENUM ('L', 'P');

-- CreateEnum
CREATE TYPE "tahapan_tugas" AS ENUM ('Sebelum pengerjaan', 'Dalam pengerjaan', 'Setelah pengerjaan');

-- CreateEnum
CREATE TYPE "status_tugas" AS ENUM ('Menunggu', 'Proses', 'Selesai');

-- CreateEnum
CREATE TYPE "jenis_cuti" AS ENUM ('Tahunan', 'Sakit', 'Alasan Penting');

-- CreateEnum
CREATE TYPE "status_approval" AS ENUM ('Menunggu', 'Disetujui', 'Ditangguhkan', 'Tidak Disetujui');

-- CreateEnum
CREATE TYPE "kode_pekerjaan_enum" AS ENUM ('1', '2', '3', '4', '5', '6');

-- CreateEnum
CREATE TYPE "jenis_laporan_enum" AS ENUM ('harian', 'trimester');

-- CreateEnum
CREATE TYPE "status_laporan_enum" AS ENUM ('menunggu', 'disetujui');

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "nama_role" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_petugas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_phl" VARCHAR(50) NOT NULL,
    "nama_phl" VARCHAR(255) NOT NULL,
    "jenis_kelamin" "jenis_kelamin" NOT NULL,
    "nik" VARCHAR(16) NOT NULL,
    "alamat" TEXT,
    "no_telp" VARCHAR(20),
    "email" VARCHAR(255),
    "password_hash" VARCHAR(255),
    "role_id" INTEGER NOT NULL,
    "status_aktif" BOOLEAN DEFAULT true,
    "ttd_url" TEXT,
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "master_petugas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "petugas_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "revoked_at" TIMESTAMPTZ,
    "user_agent" TEXT,
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "petugas_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "used_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tugas_header" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_petugas" UUID NOT NULL,
    "judul_tugas" VARCHAR(255) NOT NULL,
    "alamat" VARCHAR(500),
    "tanggal_tugas" DATE NOT NULL DEFAULT CURRENT_DATE,
    "status_tugas" "status_tugas" DEFAULT 'Menunggu',
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "kode" "kode_pekerjaan_enum",
    "sumber_informasi" TEXT,
    "kondisi_lapangan_url" TEXT,
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "tugas_header_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tugas_petugas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_tugas" UUID NOT NULL,
    "id_petugas" UUID NOT NULL,
    "status_tugas" "status_tugas" NOT NULL DEFAULT 'Menunggu',
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tugas_petugas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tugas_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_tugas" UUID NOT NULL,
    "id_petugas" UUID,
    "tahapan" "tahapan_tugas" NOT NULL,
    "latitude" DECIMAL(10,8) NOT NULL,
    "longitude" DECIMAL(11,8) NOT NULL,
    "deskripsi" TEXT,
    "url_foto" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tugas_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cuti" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_petugas" UUID NOT NULL,
    "jenis_cuti" "jenis_cuti" NOT NULL,
    "tgl_mulai" DATE NOT NULL,
    "tgl_selesai" DATE NOT NULL,
    "alasan" TEXT,
    "lampiran_url" VARCHAR(500),
    "status_approval" "status_approval" DEFAULT 'Menunggu',
    "approved_by" UUID,
    "catatan_operator" TEXT,
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cuti_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penilaian" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_petugas" UUID NOT NULL,
    "id_operator" UUID NOT NULL,
    "periode_bulan" INTEGER NOT NULL,
    "periode_tahun" INTEGER NOT NULL,
    "skor_displin_kehadiran" DECIMAL(5,2) NOT NULL,
    "skor_tanggung_jawab" DECIMAL(5,2) NOT NULL,
    "skor_kepatuhan" DECIMAL(5,2) NOT NULL,
    "total_nilai" DECIMAL(5,2),
    "catatan" TEXT,
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penilaian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penilaian_banding" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_penilaian" UUID NOT NULL,
    "catatan_petugas" TEXT NOT NULL,
    "catatan_operator" TEXT,
    "lampiran_url" VARCHAR(500),
    "status" VARCHAR(20) NOT NULL DEFAULT 'Menunggu',
    "created_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ,

    CONSTRAINT "penilaian_banding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "laporan_template_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nama_lurah" VARCHAR NOT NULL,
    "nip_lurah" VARCHAR NOT NULL,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "laporan_template_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "laporan_header" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "jenis_laporan" "jenis_laporan_enum" NOT NULL,
    "kelurahan" VARCHAR NOT NULL,
    "tanggal_laporan" DATE NOT NULL,
    "periode_akhir" DATE,
    "status" "status_laporan_enum" NOT NULL DEFAULT 'menunggu',
    "id_operator" UUID NOT NULL,
    "id_kepala_seksi" UUID,
    "approved_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "laporan_header_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "laporan_item" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "id_laporan" UUID NOT NULL,
    "id_tugas" UUID NOT NULL,
    "id_tugas_log" UUID,
    "nomor_urut" INTEGER NOT NULL,
    "foto_proses_url" JSONB,
    "keterangan" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "laporan_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_nama_role_key" ON "roles"("nama_role");

-- CreateIndex
CREATE UNIQUE INDEX "master_petugas_id_phl_key" ON "master_petugas"("id_phl");

-- CreateIndex
CREATE UNIQUE INDEX "master_petugas_email_key" ON "master_petugas"("email");

-- CreateIndex
CREATE INDEX "idx_master_petugas_role" ON "master_petugas"("role_id");

-- CreateIndex
CREATE INDEX "idx_master_petugas_status" ON "master_petugas"("status_aktif");

-- CreateIndex
CREATE INDEX "idx_master_petugas_nik" ON "master_petugas"("nik");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_token_hash_key" ON "refresh_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "idx_refresh_sessions_petugas" ON "refresh_sessions"("petugas_id");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "idx_password_reset_tokens_petugas" ON "password_reset_tokens"("petugas_id");

-- CreateIndex
CREATE INDEX "idx_tugas_header_petugas" ON "tugas_header"("id_petugas");

-- CreateIndex
CREATE INDEX "idx_tugas_header_tanggal" ON "tugas_header"("tanggal_tugas");

-- CreateIndex
CREATE INDEX "idx_tugas_header_status" ON "tugas_header"("status_tugas");

-- CreateIndex
CREATE INDEX "idx_tugas_header_coords" ON "tugas_header"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "idx_tugas_petugas_status" ON "tugas_petugas"("status_tugas");

-- CreateIndex
CREATE UNIQUE INDEX "tugas_petugas_id_tugas_id_petugas_key" ON "tugas_petugas"("id_tugas", "id_petugas");

-- CreateIndex
CREATE INDEX "idx_tugas_log_tugas" ON "tugas_log"("id_tugas");

-- CreateIndex
CREATE INDEX "idx_tugas_log_petugas" ON "tugas_log"("id_petugas");

-- CreateIndex
CREATE INDEX "idx_tugas_log_tahapan" ON "tugas_log"("tahapan");

-- CreateIndex
CREATE INDEX "idx_cuti_petugas" ON "cuti"("id_petugas");

-- CreateIndex
CREATE INDEX "idx_cuti_status" ON "cuti"("status_approval");

-- CreateIndex
CREATE INDEX "idx_cuti_tanggal" ON "cuti"("tgl_mulai", "tgl_selesai");

-- CreateIndex
CREATE INDEX "idx_penilaian_petugas" ON "penilaian"("id_petugas");

-- CreateIndex
CREATE INDEX "idx_penilaian_periode" ON "penilaian"("periode_tahun", "periode_bulan");

-- CreateIndex
CREATE UNIQUE INDEX "penilaian_id_petugas_id_operator_periode_bulan_periode_tahu_key" ON "penilaian"("id_petugas", "id_operator", "periode_bulan", "periode_tahun");

-- CreateIndex
CREATE INDEX "idx_penilaian_banding_penilaian" ON "penilaian_banding"("id_penilaian");

-- CreateIndex
CREATE INDEX "idx_penilaian_banding_status" ON "penilaian_banding"("status");

-- CreateIndex
CREATE UNIQUE INDEX "laporan_item_id_laporan_id_tugas_key" ON "laporan_item"("id_laporan", "id_tugas");

-- AddForeignKey
ALTER TABLE "master_petugas" ADD CONSTRAINT "master_petugas_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "master_petugas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "master_petugas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_header" ADD CONSTRAINT "tugas_header_id_petugas_fkey" FOREIGN KEY ("id_petugas") REFERENCES "master_petugas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_petugas" ADD CONSTRAINT "tugas_petugas_id_tugas_fkey" FOREIGN KEY ("id_tugas") REFERENCES "tugas_header"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_petugas" ADD CONSTRAINT "tugas_petugas_id_petugas_fkey" FOREIGN KEY ("id_petugas") REFERENCES "master_petugas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_log" ADD CONSTRAINT "tugas_log_id_tugas_fkey" FOREIGN KEY ("id_tugas") REFERENCES "tugas_header"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_log" ADD CONSTRAINT "tugas_log_id_petugas_fkey" FOREIGN KEY ("id_petugas") REFERENCES "master_petugas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cuti" ADD CONSTRAINT "cuti_id_petugas_fkey" FOREIGN KEY ("id_petugas") REFERENCES "master_petugas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cuti" ADD CONSTRAINT "cuti_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "master_petugas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_id_petugas_fkey" FOREIGN KEY ("id_petugas") REFERENCES "master_petugas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian" ADD CONSTRAINT "penilaian_id_operator_fkey" FOREIGN KEY ("id_operator") REFERENCES "master_petugas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penilaian_banding" ADD CONSTRAINT "penilaian_banding_id_penilaian_fkey" FOREIGN KEY ("id_penilaian") REFERENCES "penilaian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan_template_config" ADD CONSTRAINT "laporan_template_config_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "master_petugas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan_header" ADD CONSTRAINT "laporan_header_id_operator_fkey" FOREIGN KEY ("id_operator") REFERENCES "master_petugas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan_header" ADD CONSTRAINT "laporan_header_id_kepala_seksi_fkey" FOREIGN KEY ("id_kepala_seksi") REFERENCES "master_petugas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan_item" ADD CONSTRAINT "laporan_item_id_laporan_fkey" FOREIGN KEY ("id_laporan") REFERENCES "laporan_header"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan_item" ADD CONSTRAINT "laporan_item_id_tugas_fkey" FOREIGN KEY ("id_tugas") REFERENCES "tugas_header"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "laporan_item" ADD CONSTRAINT "laporan_item_id_tugas_log_fkey" FOREIGN KEY ("id_tugas_log") REFERENCES "tugas_log"("id") ON DELETE SET NULL ON UPDATE CASCADE;
