import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { mapRoleNameToCode } from '../common/constants/roles';
import {
  AdminResetPasswordInput,
  CreateAkunInput,
  UpdateAkunInput,
} from '../akun/akun.schemas';
import { PrismaService } from './prisma.service';

@Injectable()
export class AkunService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const list = await this.prisma.masterPetugas.findMany({
      where: {
        deletedAt: null,
        email: { not: null },
      },
      include: {
        role: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map((p) => ({
      id: p.id,
      petugas_id: p.id,
      email: p.email,
      is_active: p.statusAktif ?? true,
      created_at: p.createdAt,
      petugas: {
        id: p.id,
        id_phl: p.idPhl,
        nama_phl: p.namaPhl,
        role_id: p.roleId,
        nama_role: p.role.namaRole,
        role_code: mapRoleNameToCode(p.role.namaRole),
        status_aktif: p.statusAktif,
      },
    }));
  }

  async create(input: CreateAkunInput) {
    const email = input.email.trim().toLowerCase();

    const petugas = await this.prisma.masterPetugas.findFirst({
      where: { id: input.petugas_id, deletedAt: null },
    });
    if (!petugas) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Petugas tidak ditemukan',
      });
    }

    const emailTaken = await this.prisma.masterPetugas.findFirst({
      where: { email, id: { not: input.petugas_id }, deletedAt: null },
    });
    if (emailTaken) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Email sudah digunakan oleh petugas lain',
      });
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const updated = await this.prisma.masterPetugas.update({
      where: { id: petugas.id },
      data: {
        email,
        passwordHash,
        statusAktif: input.is_active ?? true,
      },
    });

    return {
      id: updated.id,
      petugas_id: updated.id,
      email: updated.email,
      is_active: updated.statusAktif,
      created_at: updated.createdAt,
    };
  }

  async update(id: string, input: UpdateAkunInput) {
    const existing = await this.prisma.masterPetugas.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Akun tidak ditemukan',
      });
    }

    const nextEmail = input.email ? input.email.trim().toLowerCase() : undefined;
    if (nextEmail && nextEmail !== existing.email) {
      const emailTaken = await this.prisma.masterPetugas.findFirst({
        where: { email: nextEmail, id: { not: id }, deletedAt: null },
      });
      if (emailTaken) {
        throw new ConflictException({
          code: 'CONFLICT',
          message: 'Email sudah digunakan oleh akun lain',
        });
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const p = await tx.masterPetugas.update({
        where: { id },
        data: {
          ...(nextEmail ? { email: nextEmail } : {}),
          ...(input.role_id !== undefined ? { roleId: input.role_id } : {}),
          ...(input.is_active !== undefined ? { statusAktif: input.is_active } : {}),
        },
      });

      if (input.is_active === false) {
        await tx.refreshSession.updateMany({
          where: { petugasId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return p;
    });

    return {
      id: updated.id,
      petugas_id: updated.id,
      email: updated.email,
      is_active: updated.statusAktif,
      updated_at: updated.updatedAt,
    };
  }

  async resetPassword(id: string, input: AdminResetPasswordInput) {
    const existing = await this.prisma.masterPetugas.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Akun tidak ditemukan',
      });
    }

    const passwordHash = await bcrypt.hash(input.new_password, 12);
    await this.prisma.$transaction([
      this.prisma.masterPetugas.update({
        where: { id },
        data: { passwordHash },
      }),
      this.prisma.refreshSession.updateMany({
        where: { petugasId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password akun berhasil direset' };
  }

  async remove(id: string) {
    const existing = await this.prisma.masterPetugas.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Akun tidak ditemukan',
      });
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.refreshSession.updateMany({
        where: { petugasId: id, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.masterPetugas.update({
        where: { id },
        data: { statusAktif: false, passwordHash: null },
      }),
    ]);

    return { message: 'Akun berhasil dihapus' };
  }
}
