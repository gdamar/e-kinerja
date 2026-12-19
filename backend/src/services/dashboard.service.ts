import { Injectable } from '@nestjs/common';
import { Prisma, StatusTugas } from '@prisma/client';
import { RoleCode } from '../common/constants/roles';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from './prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(user: AuthenticatedUser, date?: string) {
    const where: Prisma.TugasHeaderWhereInput = { deletedAt: null };
    if (date) {
      where.tanggalTugas = new Date(date);
    }
    if (user.roleCode === RoleCode.PETUGAS) {
      where.OR = [
        { idPetugas: user.petugasId },
        { assignments: { some: { idPetugas: user.petugasId } } },
      ];
    }

    const tugas = await this.prisma.tugasHeader.findMany({
      where,
      select: {
        statusTugas: true,
        assignments: user.roleCode === RoleCode.PETUGAS
          ? { where: { idPetugas: user.petugasId }, select: { statusTugas: true } }
          : false,
      },
    });

    let menunggu = 0;
    let proses = 0;
    let selesai = 0;

    for (const t of tugas) {
      const status =
        user.roleCode === RoleCode.PETUGAS && Array.isArray(t.assignments) && t.assignments[0]
          ? t.assignments[0].statusTugas
          : t.statusTugas;
      if (status === StatusTugas.Selesai) selesai++;
      else if (status === StatusTugas.Proses) proses++;
      else menunggu++;
    }

    return {
      total: tugas.length,
      menunggu,
      proses,
      selesai,
    };
  }
}
