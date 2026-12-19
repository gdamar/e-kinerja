import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { RoleCode } from '../common/constants/roles';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from './prisma.service';

export const createPenilaianSchema = z.object({
  id_petugas: z.string().uuid(),
  periode_bulan: z.number().int().min(1).max(12),
  periode_tahun: z.number().int().min(2000).max(2100),
  skor_displin_kehadiran: z.number().min(0).max(100),
  skor_tanggung_jawab: z.number().min(0).max(100),
  skor_kepatuhan: z.number().min(0).max(100),
  catatan: z.string().optional().nullable(),
});

export const updatePenilaianSchema = createPenilaianSchema
  .omit({ id_petugas: true, periode_bulan: true, periode_tahun: true })
  .partial();

export const createBandingSchema = z.object({
  catatan_petugas: z.string().min(1, 'Catatan banding wajib diisi'),
  lampiran_url: z.string().url().optional().nullable(),
});

export const approveBandingSchema = z.object({
  catatan_operator: z.string().min(1, 'Catatan operator wajib diisi'),
  skor_displin_kehadiran: z.number().min(0).max(100),
  skor_tanggung_jawab: z.number().min(0).max(100),
  skor_kepatuhan: z.number().min(0).max(100),
});

export const rejectBandingSchema = z.object({
  catatan_operator: z.string().min(1, 'Catatan operator wajib diisi'),
});

@Injectable()
export class PenilaianService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllPenilaian(user: AuthenticatedUser) {
    const where: Prisma.PenilaianWhereInput = {};
    if (user.roleCode === RoleCode.PETUGAS) {
      where.idPetugas = user.petugasId;
    }

    const list = await this.prisma.penilaian.findMany({
      where,
      include: {
        petugas: { select: { id: true, idPhl: true, namaPhl: true } },
        operator: { select: { id: true, namaPhl: true } },
        bandings: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: [{ periodeTahun: 'desc' }, { periodeBulan: 'desc' }, { createdAt: 'desc' }],
    });

    return list.map((r) => ({
      id: r.id,
      id_petugas: r.idPetugas,
      nama_phl: r.petugas.namaPhl,
      id_phl: r.petugas.idPhl,
      id_operator: r.idOperator,
      nama_operator: r.operator.namaPhl,
      periode_bulan: r.periodeBulan,
      periode_tahun: r.periodeTahun,
      skor_displin_kehadiran: Number(r.skorDisplinKehadiran),
      skor_tanggung_jawab: Number(r.skorTanggungJawab),
      skor_kepatuhan: Number(r.skorKepatuhan),
      total_nilai: r.totalNilai !== null ? Number(r.totalNilai) : null,
      catatan: r.catatan,
      created_at: r.createdAt,
      bandings: r.bandings,
    }));
  }

  async createPenilaian(user: AuthenticatedUser, input: z.infer<typeof createPenilaianSchema>) {
    const duplicate = await this.prisma.penilaian.findFirst({
      where: {
        idPetugas: input.id_petugas,
        periodeBulan: input.periode_bulan,
        periodeTahun: input.periode_tahun,
      },
    });
    if (duplicate) {
      throw new ConflictException({
        code: 'DUPLICATE_PENILAIAN',
        message: 'Penilaian untuk petugas pada periode ini sudah ada',
      });
    }

    const created = await this.prisma.penilaian.create({
      data: {
        idPetugas: input.id_petugas,
        idOperator: user.petugasId,
        periodeBulan: input.periode_bulan,
        periodeTahun: input.periode_tahun,
        skorDisplinKehadiran: input.skor_displin_kehadiran,
        skorTanggungJawab: input.skor_tanggung_jawab,
        skorKepatuhan: input.skor_kepatuhan,
        catatan: input.catatan ?? null,
      },
    });

    return {
      id: created.id,
      total_nilai: created.totalNilai !== null ? Number(created.totalNilai) : null,
    };
  }

  async updatePenilaian(id: string, input: z.infer<typeof updatePenilaianSchema>) {
    const existing = await this.prisma.penilaian.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Penilaian tidak ditemukan' });
    }

    const updated = await this.prisma.penilaian.update({
      where: { id },
      data: {
        ...(input.skor_displin_kehadiran !== undefined
          ? { skorDisplinKehadiran: input.skor_displin_kehadiran }
          : {}),
        ...(input.skor_tanggung_jawab !== undefined
          ? { skorTanggungJawab: input.skor_tanggung_jawab }
          : {}),
        ...(input.skor_kepatuhan !== undefined ? { skorKepatuhan: input.skor_kepatuhan } : {}),
        ...(input.catatan !== undefined ? { catatan: input.catatan } : {}),
      },
    });

    return {
      id: updated.id,
      total_nilai: updated.totalNilai !== null ? Number(updated.totalNilai) : null,
    };
  }

  async removePenilaian(id: string) {
    const existing = await this.prisma.penilaian.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Penilaian tidak ditemukan' });
    }
    await this.prisma.penilaian.delete({ where: { id } });
    return { message: 'Penilaian berhasil dihapus' };
  }

  async findAllBanding(user: AuthenticatedUser) {
    const where: Prisma.PenilaianBandingWhereInput = {};
    if (user.roleCode === RoleCode.PETUGAS) {
      where.penilaian = { idPetugas: user.petugasId };
    }

    return this.prisma.penilaianBanding.findMany({
      where,
      include: {
        penilaian: {
          include: {
            petugas: { select: { id: true, idPhl: true, namaPhl: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findBandingByReview(reviewId: string, user: AuthenticatedUser) {
    const review = await this.prisma.penilaian.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Penilaian tidak ditemukan' });
    }
    if (user.roleCode === RoleCode.PETUGAS && review.idPetugas !== user.petugasId) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Penilaian tidak ditemukan' });
    }
    return this.prisma.penilaianBanding.findMany({
      where: { idPenilaian: reviewId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createBanding(
    reviewId: string,
    user: AuthenticatedUser,
    input: z.infer<typeof createBandingSchema>,
  ) {
    const review = await this.prisma.penilaian.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Penilaian tidak ditemukan' });
    }
    if (review.idPetugas !== user.petugasId) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Anda hanya dapat mengajukan banding untuk penilaian milik sendiri',
      });
    }

    const pending = await this.prisma.penilaianBanding.findFirst({
      where: { idPenilaian: reviewId, status: 'Menunggu' },
    });
    if (pending) {
      throw new ConflictException({
        code: 'PENDING_BANDING_EXISTS',
        message: 'Masih ada pengajuan banding yang menunggu tinjauan pada penilaian ini',
      });
    }

    return this.prisma.penilaianBanding.create({
      data: {
        idPenilaian: reviewId,
        catatanPetugas: input.catatan_petugas,
        lampiranUrl: input.lampiran_url ?? null,
        status: 'Menunggu',
      },
    });
  }

  async approveBanding(id: string, input: z.infer<typeof approveBandingSchema>) {
    const banding = await this.prisma.penilaianBanding.findUnique({ where: { id } });
    if (!banding) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Banding tidak ditemukan' });
    }
    if (banding.status !== 'Menunggu') {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Banding sudah diproses sebelumnya',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedBanding = await tx.penilaianBanding.update({
        where: { id },
        data: {
          status: 'Disetujui',
          catatanOperator: input.catatan_operator,
          reviewedAt: new Date(),
        },
      });

      await tx.penilaian.update({
        where: { id: banding.idPenilaian },
        data: {
          skorDisplinKehadiran: input.skor_displin_kehadiran,
          skorTanggungJawab: input.skor_tanggung_jawab,
          skorKepatuhan: input.skor_kepatuhan,
        },
      });

      return updatedBanding;
    });
  }

  async rejectBanding(id: string, input: z.infer<typeof rejectBandingSchema>) {
    const banding = await this.prisma.penilaianBanding.findUnique({ where: { id } });
    if (!banding) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Banding tidak ditemukan' });
    }
    if (banding.status !== 'Menunggu') {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Banding sudah diproses sebelumnya',
      });
    }

    return this.prisma.penilaianBanding.update({
      where: { id },
      data: {
        status: 'Ditolak',
        catatanOperator: input.catatan_operator,
        reviewedAt: new Date(),
      },
    });
  }
}
