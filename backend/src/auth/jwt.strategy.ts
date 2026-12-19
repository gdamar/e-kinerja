import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { mapRoleNameToCode } from '../common/constants/roles';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../services/prisma.service';

export interface JwtPayload {
  sub: string; // akunId
  petugasId: string;
  email: string;
  roleId: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const petugas = await this.prisma.masterPetugas.findFirst({
      where: {
        id: payload.petugasId || payload.sub,
        deletedAt: null,
        statusAktif: true,
      },
      include: {
        role: true,
      },
    });

    if (!petugas) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Akun tidak ditemukan atau tidak aktif',
      });
    }

    return {
      akunId: petugas.id,
      petugasId: petugas.id,
      email: petugas.email ?? payload.email,
      roleId: petugas.roleId,
      roleName: petugas.role.namaRole,
      roleCode: mapRoleNameToCode(petugas.role.namaRole),
    };
  }
}
