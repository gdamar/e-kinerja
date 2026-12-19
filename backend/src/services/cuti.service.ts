import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JenisCuti, Prisma, StatusApproval } from '@prisma/client';
import { z } from 'zod';
import { RoleCode } from '../common/constants/roles';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from './prisma.service';

export const createCutiSchema = z
  .object({
    jenis_cuti: z.enum(['Tahunan', 'Sakit', 'Alasan Penting']),
    tgl_mulai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
    tgl_selesai: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
    alasan: z.string().min(1, 'Alasan cuti wajib diisi'),
    lampiran_url: z.string().url().optional().nullable(),
  })
  .refine((d) => d.tgl_selesai >= d.tgl_mulai, {
    message: 'Tanggal selesai tidak boleh sebelum tanggal mulai',
    path: ['tgl_selesai'],
  });

export const cutiDecisionSchema = z.object({
  status_approval: z.enum(['Disetujui', 'Ditangguhkan', 'Tidak Disetujui']),
  catatan_operator: z.string().optional().nullable(),
});

export type CreateCutiInput = z.infer<typeof createCutiSchema>;
export type CutiDecisionInput = z.infer<typeof cutiDecisionSchema>;

const JENIS_CUTI_MAP: Record<string, JenisCuti> = {
  Tahunan: JenisCuti.Tahunan,
  Sakit: JenisCuti.Sakit,
  'Alasan Penting': JenisCuti.ALASAN_PENTING,
};

const STATUS_APPROVAL_MAP: Record<string, StatusApproval> = {
  Disetujui: StatusApproval.Disetujui,
  Ditangguhkan: StatusApproval.Ditangguhkan,
  'Tidak Disetujui': StatusApproval.TIDAK_DISETUJUI,
};

const ANNUAL_QUOTA_DAYS = 12;

@Injectable()
export class CutiService {
  constructor(private readonly prisma: PrismaService) {}

  private countDaysInclusive(start: Date, end: Date): number {
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.floor((end.getTime() - start.getTime()) / msPerDay) + 1;
  }

  async getQuota(petugasId: string, year?: number) {
    const targetYear = year ?? new Date().getFullYear();
    const yearStart = new Date(`${targetYear}-01-01`);
    const yearEnd = new Date(`${targetYear}-12-31`);

    const approvedCuti = await this.prisma.cuti.findMany({
      where: {
        idPetugas: petugasId,
        jenisCuti: JenisCuti.Tahunan,
        statusApproval: StatusApproval.Disetujui,
        tglMulai: { lte: yearEnd },
        tglSelesai: { gte: yearStart },
      },
    });

    let usedDays = 0;
    for (const cuti of approvedCuti) {
      const effectiveStart = cuti.tglMulai < yearStart ? yearStart : cuti.tglMulai;
      const effectiveEnd = cuti.tglSelesai > yearEnd ? yearEnd : cuti.tglSelesai;
      usedDays += this.countDaysInclusive(effectiveStart, effectiveEnd);
    }

    return {
      tahun: targetYear,
      total: ANNUAL_QUOTA_DAYS,
      used: usedDays,
      remaining: Math.max(0, ANNUAL_QUOTA_DAYS - usedDays),
    };
  }

  async findAll(user: AuthenticatedUser) {
    const where: Prisma.CutiWhereInput = {};
    if (user.roleCode === RoleCode.PETUGAS) {
      where.idPetugas = user.petugasId;
    }

    const cuti = await this.prisma.cuti.findMany({
      where,
      include: {
        petugas: { select: { id: true, idPhl: true, namaPhl: true } },
        approver: { select: { id: true, namaPhl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return cuti.map((l) => ({
      id: l.id,
      id_petugas: l.idPetugas,
      nama_phl: l.petugas.namaPhl,
      id_phl: l.petugas.idPhl,
      jenis_cuti: l.jenisCuti === JenisCuti.ALASAN_PENTING ? 'Alasan Penting' : l.jenisCuti,
      tgl_mulai: l.tglMulai,
      tgl_selesai: l.tglSelesai,
      alasan: l.alasan,
      lampiran_url: l.lampiranUrl,
      status_approval:
        l.statusApproval === StatusApproval.TIDAK_DISETUJUI
          ? 'Tidak Disetujui'
          : l.statusApproval,
      approved_by: l.approvedBy,
      approver_name: l.approver?.namaPhl ?? null,
      catatan_operator: l.catatanOperator,
      created_at: l.createdAt,
    }));
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const cuti = await this.prisma.cuti.findUnique({
      where: { id },
      include: {
        petugas: { select: { id: true, idPhl: true, namaPhl: true } },
        approver: { select: { id: true, namaPhl: true } },
      },
    });
    if (!cuti) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Data cuti tidak ditemukan' });
    }
    if (user.roleCode === RoleCode.PETUGAS && cuti.idPetugas !== user.petugasId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Akses ditolak' });
    }
    return cuti;
  }

  async create(user: AuthenticatedUser, input: CreateCutiInput) {
    const start = new Date(input.tgl_mulai);
    const end = new Date(input.tgl_selesai);

    if (input.jenis_cuti === 'Tahunan') {
      const requestedDays = this.countDaysInclusive(start, end);
      const quota = await this.getQuota(user.petugasId, start.getFullYear());
      if (requestedDays > quota.remaining) {
        throw new ConflictException({
          code: 'CONFLICT',
          message: `Sisa kuota cuti tahunan (${quota.remaining} hari) tidak mencukupi`,
        });
      }
    }

    const created = await this.prisma.cuti.create({
      data: {
        idPetugas: user.petugasId,
        jenisCuti: JENIS_CUTI_MAP[input.jenis_cuti],
        tglMulai: start,
        tglSelesai: end,
        alasan: input.alasan,
        lampiranUrl: input.lampiran_url ?? null,
        statusApproval: StatusApproval.Menunggu,
      },
    });

    return { id: created.id, status_approval: created.statusApproval };
  }

  async decide(id: string, user: AuthenticatedUser, input: CutiDecisionInput) {
    const existing = await this.prisma.cuti.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Data cuti tidak ditemukan' });
    }
    if (existing.statusApproval !== StatusApproval.Menunggu) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Pengajuan cuti sudah diproses sebelumnya',
      });
    }

    const updated = await this.prisma.cuti.update({
      where: { id },
      data: {
        statusApproval: STATUS_APPROVAL_MAP[input.status_approval],
        approvedBy: user.petugasId,
        catatanOperator: input.catatan_operator ?? null,
      },
    });

    return {
      id: updated.id,
      status_approval: input.status_approval,
      approved_by: updated.approvedBy,
    };
  }
}
