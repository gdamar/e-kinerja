import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { mapRoleNameToCode } from '../common/constants/roles';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const roles = await this.prisma.role.findMany({
      orderBy: { id: 'asc' },
    });

    return roles.map((role) => ({
      id: role.id,
      nama_role: role.namaRole,
      role_code: mapRoleNameToCode(role.namaRole),
      created_at: role.createdAt,
    }));
  }
}
