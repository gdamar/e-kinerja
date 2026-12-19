import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AkunModule } from './modules/akun.module';
import { AuthModule } from './modules/auth.module';
import { validateEnv } from './config/env.schema';
import { DashboardModule } from './modules/dashboard.module';
import { HealthModule } from './modules/health.module';
import { CutiModule } from './modules/cuti.module';
import { MailModule } from './modules/mail.module';
import { PenilaianModule } from './modules/penilaian.module';
import { PetugasModule } from './modules/petugas.module';
import { PrismaModule } from './modules/prisma.module';
import { LaporanModule } from './modules/laporan.module';
import { RolesModule } from './modules/roles.module';
import { StorageModule } from './modules/storage.module';
import { TugasModule } from './modules/tugas.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    PrismaModule,
    HealthModule,
    AuthModule,
    RolesModule,
    AkunModule,
    PetugasModule,
    TugasModule,
    DashboardModule,
    CutiModule,
    PenilaianModule,
    StorageModule,
    LaporanModule,
    MailModule,
  ],
})
export class AppModule {}
