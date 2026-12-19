import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JenisKelamin, Prisma } from '@prisma/client';
import { PetugasFormInput } from '../../spec/schemas/petugas.schemas';
import { mapRoleNameToCode } from '../common/constants/roles';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from './prisma.service';

@Injectable()
export class PetugasService {
  constructor(private readonly prisma: PrismaService) {}

  private formatPetugas(p: Prisma.MasterPetugasGetPayload<{ include: { role: true } }>) {
    return {
      id: p.id,
      id_phl: p.idPhl,
      nama_phl: p.namaPhl,
      jenis_kelamin: p.jenisKelamin,
      nik: p.nik,
      alamat: p.alamat,
      no_telp: p.noTelp,
      email: p.email,
      role_id: p.roleId,
      nama_role: p.role?.namaRole,
      role_code: p.role ? mapRoleNameToCode(p.role.namaRole) : undefined,
      status_aktif: p.statusAktif,
      ttd_url: p.ttdUrl,
      created_at: p.createdAt,
      updated_at: p.updatedAt,
    };
  }

  async findAll(query: { role_id?: string; status_aktif?: string; search?: string }) {
    const where: Prisma.MasterPetugasWhereInput = { deletedAt: null };
    if (query.role_id) {
      where.roleId = Number(query.role_id);
    }
    if (query.status_aktif !== undefined) {
      where.statusAktif = query.status_aktif === 'true';
    }
    if (query.search) {
      where.OR = [
        { namaPhl: { contains: query.search, mode: 'insensitive' } },
        { idPhl: { contains: query.search, mode: 'insensitive' } },
        { nik: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const list = await this.prisma.masterPetugas.findMany({
      where,
      include: { role: true },
      orderBy: { namaPhl: 'asc' },
    });

    return list.map((p) => this.formatPetugas(p));
  }

  async findOne(id: string) {
    const petugas = await this.prisma.masterPetugas.findFirst({
      where: { id, deletedAt: null },
      include: { role: true },
    });
    if (!petugas) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Petugas tidak ditemukan' });
    }
    return this.formatPetugas(petugas);
  }

  async create(input: PetugasFormInput) {
    const email = input.email ? input.email.trim().toLowerCase() : null;

    const conflict = await this.prisma.masterPetugas.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { nik: input.nik },
          ...(email ? [{ email }] : []),
        ],
      },
    });
    if (conflict) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'NIK atau email sudah terdaftar',
      });
    }

    const generatedIdPhl = `PHL-${Date.now().toString(36).toUpperCase()}`;

    const created = await this.prisma.masterPetugas.create({
      data: {
        idPhl: generatedIdPhl,
        namaPhl: input.nama_phl,
        jenisKelamin: input.jenis_kelamin as JenisKelamin,
        nik: input.nik,
        alamat: input.alamat ?? null,
        noTelp: input.no_telp ?? null,
        email,
        roleId: Number(input.role_id),
        statusAktif: input.status_aktif ?? true,
      },
      include: { role: true },
    });

    return this.formatPetugas(created);
  }

  async update(id: string, input: Partial<PetugasFormInput>) {
    const existing = await this.prisma.masterPetugas.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Petugas tidak ditemukan' });
    }

    const nextEmail = input.email !== undefined ? (input.email ? input.email.trim().toLowerCase() : null) : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      const p = await tx.masterPetugas.update({
        where: { id },
        data: {
          ...(input.nama_phl !== undefined ? { namaPhl: input.nama_phl } : {}),
          ...(input.jenis_kelamin !== undefined ? { jenisKelamin: input.jenis_kelamin as JenisKelamin } : {}),
          ...(input.nik !== undefined ? { nik: input.nik } : {}),
          ...(input.alamat !== undefined ? { alamat: input.alamat } : {}),
          ...(input.no_telp !== undefined ? { noTelp: input.no_telp } : {}),
          ...(nextEmail !== undefined ? { email: nextEmail } : {}),
          ...(input.role_id !== undefined ? { roleId: Number(input.role_id) } : {}),
          ...(input.status_aktif !== undefined ? { statusAktif: input.status_aktif } : {}),
        },
        include: { role: true },
      });

      return p;
    });

    return this.formatPetugas(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.masterPetugas.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Petugas tidak ditemukan' });
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.masterPetugas.update({
        where: { id },
        data: { deletedAt: now, statusAktif: false },
      }),
      this.prisma.refreshSession.updateMany({
        where: { petugasId: id, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    return { message: 'Petugas berhasil dihapus' };
  }

  async updateSignature(id: string, user: AuthenticatedUser, ttdUrl: string) {
    if (user.petugasId !== id) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Anda hanya dapat mengubah tanda tangan milik sendiri',
      });
    }

    const updated = await this.prisma.masterPetugas.update({
      where: { id },
      data: { ttdUrl },
      include: { role: true },
    });

    return this.formatPetugas(updated);
  }
}
