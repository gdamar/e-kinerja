import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordRequestInput,
} from '../../spec/schemas/auth.schemas';
import { mapRoleNameToCode } from '../common/constants/roles';
import { MailService } from './mail.service';
import { PrismaService } from './prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private generateOpaqueToken(): string {
    return crypto.randomBytes(48).toString('base64url');
  }

  async signIn(input: LoginInput, userAgent?: string, ipAddress?: string) {
    const email = input.email.trim().toLowerCase();
    const petugas = await this.prisma.masterPetugas.findFirst({
      where: {
        email,
        deletedAt: null,
      },
      include: {
        role: true,
      },
    });

    if (!petugas || !petugas.statusAktif || !petugas.passwordHash) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email atau password salah',
      });
    }

    const passwordValid = await bcrypt.compare(input.password, petugas.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email atau password salah',
      });
    }

    const accessToken = await this.jwtService.signAsync({
      sub: petugas.id,
      petugasId: petugas.id,
      email: petugas.email ?? email,
      roleId: petugas.roleId,
    });

    const refreshToken = this.generateOpaqueToken();
    const refreshTtlDays = this.configService.get<number>('REFRESH_TOKEN_TTL_DAYS', 30);
    const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.prisma.refreshSession.create({
      data: {
        petugasId: petugas.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        userAgent,
        ipAddress,
      },
    });

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt: expiresAt,
      user: {
        id: petugas.id,
        id_phl: petugas.idPhl,
        nama_phl: petugas.namaPhl,
        email: petugas.email,
        role_id: petugas.roleId,
        nama_role: petugas.role.namaRole,
        role_code: mapRoleNameToCode(petugas.role.namaRole),
        ttd_url: petugas.ttdUrl,
      },
    };
  }

  async refresh(refreshToken: string, userAgent?: string, ipAddress?: string) {
    if (!refreshToken) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token tidak ditemukan',
      });
    }

    const tokenHash = this.hashToken(refreshToken);
    const existing = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: {
        petugas: {
          include: { role: true },
        },
      },
    });

    if (
      !existing ||
      existing.revokedAt !== null ||
      existing.expiresAt <= new Date() ||
      existing.petugas.deletedAt !== null ||
      !existing.petugas.statusAktif
    ) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token tidak valid atau telah kedaluwarsa',
      });
    }

    const newRefreshToken = this.generateOpaqueToken();
    const refreshTtlDays = this.configService.get<number>('REFRESH_TOKEN_TTL_DAYS', 30);
    const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.refreshSession.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshSession.create({
        data: {
          petugasId: existing.petugasId,
          tokenHash: this.hashToken(newRefreshToken),
          expiresAt,
          userAgent,
          ipAddress,
        },
      }),
    ]);

    const accessToken = await this.jwtService.signAsync({
      sub: existing.petugas.id,
      petugasId: existing.petugas.id,
      email: existing.petugas.email ?? '',
      roleId: existing.petugas.roleId,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      refreshExpiresAt: expiresAt,
    };
  }

  async signOut(refreshToken?: string) {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.prisma.refreshSession.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { message: 'Berhasil keluar' };
  }

  async getMe(petugasId: string) {
    const petugas = await this.prisma.masterPetugas.findFirst({
      where: { id: petugasId, deletedAt: null },
      include: { role: true },
    });

    if (!petugas) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Profil petugas tidak ditemukan',
      });
    }

    return {
      id: petugas.id,
      id_phl: petugas.idPhl,
      nama_phl: petugas.namaPhl,
      jenis_kelamin: petugas.jenisKelamin,
      nik: petugas.nik,
      alamat: petugas.alamat,
      no_telp: petugas.noTelp,
      email: petugas.email,
      role_id: petugas.roleId,
      nama_role: petugas.role.namaRole,
      role_code: mapRoleNameToCode(petugas.role.namaRole),
      status_aktif: petugas.statusAktif,
      ttd_url: petugas.ttdUrl,
    };
  }

  async changePassword(petugasId: string, input: ChangePasswordInput) {
    const petugas = await this.prisma.masterPetugas.findFirst({
      where: { id: petugasId, deletedAt: null },
    });
    if (!petugas || !petugas.passwordHash) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Akun tidak ditemukan',
      });
    }

    const valid = await bcrypt.compare(input.currentPassword, petugas.passwordHash);
    if (!valid) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Password saat ini salah',
      });
    }

    const newHash = await bcrypt.hash(input.newPassword, 12);
    await this.prisma.$transaction([
      this.prisma.masterPetugas.update({
        where: { id: petugas.id },
        data: { passwordHash: newHash },
      }),
      this.prisma.refreshSession.updateMany({
        where: { petugasId: petugas.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password berhasil diperbarui' };
  }

  async forgotPassword(input: ForgotPasswordInput) {
    const email = input.email.trim().toLowerCase();
    const petugas = await this.prisma.masterPetugas.findFirst({
      where: { email, deletedAt: null, statusAktif: true },
    });

    if (petugas && petugas.email) {
      const rawToken = this.generateOpaqueToken();
      const ttlMinutes = this.configService.get<number>('RESET_TOKEN_TTL_MINUTES', 60);
      const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

      await this.prisma.passwordResetToken.create({
        data: {
          petugasId: petugas.id,
          tokenHash: this.hashToken(rawToken),
          expiresAt,
        },
      });

      await this.mailService.sendPasswordResetEmail(
        petugas.email,
        petugas.namaPhl,
        rawToken,
        ttlMinutes,
      );
    }

    return {
      message: 'Jika email terdaftar, link pemulihan akan dikirim.',
    };
  }

  async resetPassword(input: ResetPasswordRequestInput) {
    const tokenHash = this.hashToken(input.token);
    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: { petugas: true },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt <= new Date() ||
      resetRecord.petugas.deletedAt !== null
    ) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Token reset password tidak valid atau telah kedaluwarsa',
      });
    }

    const newHash = await bcrypt.hash(input.newPassword, 12);
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.masterPetugas.update({
        where: { id: resetRecord.petugasId },
        data: { passwordHash: newHash },
      }),
      this.prisma.refreshSession.updateMany({
        where: { petugasId: resetRecord.petugasId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { message: 'Password berhasil direset' };
  }
}
