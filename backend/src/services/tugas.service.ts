import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { KodePekerjaanEnum, Prisma, StatusTugas, TahapanTugas } from '@prisma/client';
import { z } from 'zod';
import { RoleCode } from '../common/constants/roles';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from './prisma.service';

export const createTugasSchema = z.object({
  judul_tugas: z.string().min(1, 'Judul tugas wajib diisi').max(255),
  alamat: z.string().max(500).optional().nullable(),
  tanggal_tugas: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  kode: z.enum(['1', '2', '3', '4', '5', '6']).optional().nullable(),
  sumber_informasi: z.string().optional().nullable(),
  kondisi_lapangan_url: z.string().url().optional().nullable(),
  petugas_ids: z.array(z.string().uuid()).min(1, 'Minimal 1 petugas harus ditugaskan'),
});

export const createTugasLogSchema = z.object({
  tahapan: z.enum(['Sebelum pengerjaan', 'Dalam pengerjaan', 'Setelah pengerjaan']),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  deskripsi: z.string().min(1, 'Deskripsi wajib diisi'),
  url_foto: z
    .array(z.string().url())
    .min(1, 'Minimal 1 foto wajib diunggah')
    .max(3, 'Maksimal 3 foto'),
});

export type CreateTugasInput = z.infer<typeof createTugasSchema>;
export type CreateTugasLogInput = z.infer<typeof createTugasLogSchema>;

const KODE_MAP: Record<string, KodePekerjaanEnum> = {
  '1': KodePekerjaanEnum.KODE_1,
  '2': KodePekerjaanEnum.KODE_2,
  '3': KodePekerjaanEnum.KODE_3,
  '4': KodePekerjaanEnum.KODE_4,
  '5': KodePekerjaanEnum.KODE_5,
  '6': KodePekerjaanEnum.KODE_6,
};

const TAHAPAN_MAP: Record<string, TahapanTugas> = {
  'Sebelum pengerjaan': TahapanTugas.SEBELUM_PENGERJAAN,
  'Dalam pengerjaan': TahapanTugas.DALAM_PENGERJAAN,
  'Setelah pengerjaan': TahapanTugas.SETELAH_PENGERJAAN,
};

@Injectable()
export class TugasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: AuthenticatedUser) {
    const where: Prisma.TugasHeaderWhereInput = { deletedAt: null };
    if (user.roleCode === RoleCode.PETUGAS) {
      where.OR = [
        { idPetugas: user.petugasId },
        { assignments: { some: { idPetugas: user.petugasId } } },
      ];
    }

    const tugas = await this.prisma.tugasHeader.findMany({
      where,
      include: {
        assignments: {
          include: {
            petugas: {
              select: { id: true, idPhl: true, namaPhl: true },
            },
          },
        },
      },
      orderBy: [{ tanggalTugas: 'desc' }, { createdAt: 'desc' }],
    });

    return tugas.map((t) => {
      const myAssignment = t.assignments.find((a) => a.idPetugas === user.petugasId);
      return {
        id: t.id,
        id_petugas: t.idPetugas,
        judul_tugas: t.judulTugas,
        alamat: t.alamat,
        tanggal_tugas: t.tanggalTugas,
        status_tugas: t.statusTugas,
        individual_status: myAssignment?.statusTugas ?? t.statusTugas,
        latitude: t.latitude ? Number(t.latitude) : null,
        longitude: t.longitude ? Number(t.longitude) : null,
        kode: t.kode,
        sumber_informasi: t.sumberInformasi,
        kondisi_lapangan_url: t.kondisiLapanganUrl,
        created_at: t.createdAt,
        updated_at: t.updatedAt,
        assignments: t.assignments.map((a) => ({
          id_petugas: a.idPetugas,
          status_tugas: a.statusTugas,
          nama_phl: a.petugas.namaPhl,
          id_phl: a.petugas.idPhl,
        })),
      };
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const tugas = await this.prisma.tugasHeader.findFirst({
      where: { id, deletedAt: null },
      include: {
        assignments: {
          include: {
            petugas: {
              select: { id: true, idPhl: true, namaPhl: true },
            },
          },
        },
        logs: {
          orderBy: { createdAt: 'desc' },
          include: {
            petugas: {
              select: { id: true, namaPhl: true },
            },
          },
        },
      },
    });

    if (!tugas) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Tugas tidak ditemukan' });
    }

    if (user.roleCode === RoleCode.PETUGAS) {
      const isAssigned =
        tugas.idPetugas === user.petugasId ||
        tugas.assignments.some((a) => a.idPetugas === user.petugasId);
      if (!isAssigned) {
        throw new NotFoundException({
          code: 'NOT_FOUND',
          message: 'Tugas tidak ditemukan',
        });
      }
    }

    return {
      id: tugas.id,
      id_petugas: tugas.idPetugas,
      judul_tugas: tugas.judulTugas,
      alamat: tugas.alamat,
      tanggal_tugas: tugas.tanggalTugas,
      status_tugas: tugas.statusTugas,
      latitude: tugas.latitude ? Number(tugas.latitude) : null,
      longitude: tugas.longitude ? Number(tugas.longitude) : null,
      kode: tugas.kode,
      sumber_informasi: tugas.sumberInformasi,
      kondisi_lapangan_url: tugas.kondisiLapanganUrl,
      created_at: tugas.createdAt,
      updated_at: tugas.updatedAt,
      assignments: tugas.assignments.map((a) => ({
        id_petugas: a.idPetugas,
        status_tugas: a.statusTugas,
        nama_phl: a.petugas.namaPhl,
        id_phl: a.petugas.idPhl,
      })),
      logs: tugas.logs.map((l) => ({
        id: l.id,
        id_tugas: l.idTugas,
        id_petugas: l.idPetugas,
        nama_petugas: l.petugas?.namaPhl ?? null,
        tahapan: l.tahapan,
        latitude: Number(l.latitude),
        longitude: Number(l.longitude),
        deskripsi: l.deskripsi,
        url_foto: l.urlFoto,
        created_at: l.createdAt,
      })),
    };
  }

  async create(input: CreateTugasInput) {
    const uniquePetugasIds = Array.from(new Set(input.petugas_ids));
    const primaryPetugasId = uniquePetugasIds[0];

    const created = await this.prisma.$transaction(async (tx) => {
      const header = await tx.tugasHeader.create({
        data: {
          idPetugas: primaryPetugasId,
          judulTugas: input.judul_tugas,
          alamat: input.alamat ?? null,
          tanggalTugas: new Date(input.tanggal_tugas),
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          kode: input.kode ? KODE_MAP[input.kode] : null,
          sumberInformasi: input.sumber_informasi ?? null,
          kondisiLapanganUrl: input.kondisi_lapangan_url ?? null,
          statusTugas: StatusTugas.Menunggu,
        },
      });

      await tx.tugasPetugas.createMany({
        data: uniquePetugasIds.map((pid) => ({
          idTugas: header.id,
          idPetugas: pid,
          statusTugas: StatusTugas.Menunggu,
        })),
      });

      return header;
    });

    return { id: created.id, judul_tugas: created.judulTugas, status_tugas: created.statusTugas };
  }

  async update(id: string, input: Partial<CreateTugasInput>) {
    const existing = await this.prisma.tugasHeader.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Tugas tidak ditemukan' });
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const uniquePetugasIds = input.petugas_ids ? Array.from(new Set(input.petugas_ids)) : null;

      const header = await tx.tugasHeader.update({
        where: { id },
        data: {
          ...(input.judul_tugas !== undefined ? { judulTugas: input.judul_tugas } : {}),
          ...(input.alamat !== undefined ? { alamat: input.alamat } : {}),
          ...(input.tanggal_tugas !== undefined ? { tanggalTugas: new Date(input.tanggal_tugas) } : {}),
          ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
          ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
          ...(input.kode !== undefined ? { kode: input.kode ? KODE_MAP[input.kode] : null } : {}),
          ...(input.sumber_informasi !== undefined ? { sumberInformasi: input.sumber_informasi } : {}),
          ...(input.kondisi_lapangan_url !== undefined ? { kondisiLapanganUrl: input.kondisi_lapangan_url } : {}),
          ...(uniquePetugasIds ? { idPetugas: uniquePetugasIds[0] } : {}),
        },
      });

      if (uniquePetugasIds) {
        await tx.tugasPetugas.deleteMany({ where: { idTugas: id } });
        await tx.tugasPetugas.createMany({
          data: uniquePetugasIds.map((pid) => ({
            idTugas: id,
            idPetugas: pid,
            statusTugas: StatusTugas.Menunggu,
          })),
        });
      }

      return header;
    });

    return { id: updated.id, judul_tugas: updated.judulTugas, updated_at: updated.updatedAt };
  }

  async remove(id: string) {
    const existing = await this.prisma.tugasHeader.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Tugas tidak ditemukan' });
    }

    await this.prisma.tugasHeader.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Tugas berhasil dihapus' };
  }

  async addLog(id: string, user: AuthenticatedUser, input: CreateTugasLogInput) {
    const tugas = await this.prisma.tugasHeader.findFirst({
      where: { id, deletedAt: null },
      include: { assignments: true },
    });
    if (!tugas) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Tugas tidak ditemukan' });
    }

    const isAssigned =
      tugas.idPetugas === user.petugasId ||
      tugas.assignments.some((a) => a.idPetugas === user.petugasId);
    if (!isAssigned) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Anda tidak ditugaskan pada tugas ini',
      });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const tugasDateStr = tugas.tanggalTugas.toISOString().slice(0, 10);
    if (todayStr !== tugasDateStr) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Log tugas hanya dapat dikirim pada tanggal tugas hari ini',
      });
    }

    const nextIndividualStatus =
      input.tahapan === 'Setelah pengerjaan' ? StatusTugas.Selesai : StatusTugas.Proses;

    const log = await this.prisma.$transaction(async (tx) => {
      const createdLog = await tx.tugasLog.create({
        data: {
          idTugas: id,
          idPetugas: user.petugasId,
          tahapan: TAHAPAN_MAP[input.tahapan],
          latitude: input.latitude,
          longitude: input.longitude,
          deskripsi: input.deskripsi,
          urlFoto: input.url_foto,
        },
      });

      await tx.tugasPetugas.upsert({
        where: {
          idTugas_idPetugas: { idTugas: id, idPetugas: user.petugasId },
        },
        update: { statusTugas: nextIndividualStatus },
        create: {
          idTugas: id,
          idPetugas: user.petugasId,
          statusTugas: nextIndividualStatus,
        },
      });

      const allAssignments = await tx.tugasPetugas.findMany({
        where: { idTugas: id },
      });

      let aggregateStatus: StatusTugas = StatusTugas.Menunggu;
      if (allAssignments.length > 0 && allAssignments.every((a) => a.statusTugas === StatusTugas.Selesai)) {
        aggregateStatus = StatusTugas.Selesai;
      } else if (
        allAssignments.some(
          (a) => a.statusTugas === StatusTugas.Proses || a.statusTugas === StatusTugas.Selesai,
        )
      ) {
        aggregateStatus = StatusTugas.Proses;
      }

      await tx.tugasHeader.update({
        where: { id },
        data: { statusTugas: aggregateStatus },
      });

      return createdLog;
    });

    return {
      id: log.id,
      id_tugas: log.idTugas,
      id_petugas: log.idPetugas,
      tahapan: input.tahapan,
      url_foto: log.urlFoto,
      created_at: log.createdAt,
    };
  }
}
