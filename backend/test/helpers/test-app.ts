import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { AppModule } from '../../src/app.module';
import { GlobalExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { MailService } from '../../src/services/mail.service';
import { PrismaService } from '../../src/services/prisma.service';
import { StorageService } from '../../src/services/storage.service';

export const FIXTURE_IDS = {
  PETUGAS: '11111111-1111-4111-8111-111111111111',
  OPERATOR: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  KEPALA_SESI: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  ACCOUNT_PETUGAS: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  ACCOUNT_OPERATOR: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  ACCOUNT_KEPALA: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  TUGAS: '22222222-2222-4222-8222-222222222222',
  TUGAS_LOG: '33333333-3333-4333-8333-333333333333',
  CUTI: '44444444-4444-4444-8444-444444444444',
  PENILAIAN: '55555555-5555-4555-8555-555555555555',
  BANDING: '66666666-6666-4666-8666-666666666666',
  LAPORAN: '77777777-7777-4777-8777-777777777777',
  LAPORAN_ITEM: '88888888-8888-4888-8888-888888888888',
};

type MockMethod = jest.Mock;

interface TestPrismaMock {
  $connect: MockMethod;
  $disconnect: MockMethod;
  $queryRaw: MockMethod;
  $transaction: MockMethod;
  role: { findMany: MockMethod };
  refreshSession: {
    create: MockMethod;
    findUnique: MockMethod;
    update: MockMethod;
    updateMany: MockMethod;
  };
  passwordResetToken: {
    create: MockMethod;
    findUnique: MockMethod;
    update: MockMethod;
  };
  masterPetugas: {
    findFirst: MockMethod;
    findMany: MockMethod;
    create: MockMethod;
    update: MockMethod;
  };
  tugasHeader: {
    findMany: MockMethod;
    findFirst: MockMethod;
    create: MockMethod;
    update: MockMethod;
  };
  tugasPetugas: {
    createMany: MockMethod;
    deleteMany: MockMethod;
    upsert: MockMethod;
    findMany: MockMethod;
  };
  tugasLog: { create: MockMethod };
  cuti: {
    findMany: MockMethod;
    findUnique: MockMethod;
    create: MockMethod;
    update: MockMethod;
  };
  penilaian: {
    findMany: MockMethod;
    findFirst: MockMethod;
    findUnique: MockMethod;
    create: MockMethod;
    update: MockMethod;
    delete: MockMethod;
  };
  penilaianBanding: {
    findMany: MockMethod;
    findFirst: MockMethod;
    findUnique: MockMethod;
    create: MockMethod;
    update: MockMethod;
  };
  laporanTemplateConfig: {
    findFirst: MockMethod;
    create: MockMethod;
    update: MockMethod;
  };
  laporanHeader: {
    findMany: MockMethod;
    findFirst: MockMethod;
    create: MockMethod;
    update: MockMethod;
  };
  laporanItem: { createMany: MockMethod; deleteMany: MockMethod };
}

export function createMockPrisma(): TestPrismaMock {
  const mock: TestPrismaMock = {
    $connect: jest.fn().mockResolvedValue(undefined),
    $disconnect: jest.fn().mockResolvedValue(undefined),
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    $transaction: jest.fn(async (
      arg: ((tx: TestPrismaMock) => Promise<unknown>) | Promise<unknown>[],
    ) => {
      if (typeof arg === 'function') {
        return arg(mock);
      }
      return Promise.all(arg);
    }),
    role: {
      findMany: jest.fn(),
    },
    refreshSession: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    passwordResetToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    masterPetugas: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    tugasHeader: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    tugasPetugas: {
      createMany: jest.fn(),
      deleteMany: jest.fn(),
      upsert: jest.fn(),
      findMany: jest.fn(),
    },
    tugasLog: {
      create: jest.fn(),
    },
    cuti: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    penilaian: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    penilaianBanding: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    laporanTemplateConfig: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    laporanHeader: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    laporanItem: {
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };
  return mock;
}

export async function createTestApp() {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/ekinerja_test';
  process.env.JWT_ACCESS_SECRET = 'test-secret-key-minimum-32-characters-long';
  process.env.JWT_ACCESS_EXPIRES_IN = '15m';

  const prismaMock = createMockPrisma();
  const mailMock = {
    sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
  };
  const storageMock = {
    validateFile: jest.fn(),
    uploadFile: jest.fn().mockResolvedValue({
      path: 'test/path.png',
      publicUrl: 'https://storage.example.test/test/path.png',
    }),
    deleteFile: jest.fn().mockResolvedValue(undefined),
  };

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PrismaService)
    .useValue(prismaMock)
    .overrideProvider(MailService)
    .useValue(mailMock)
    .overrideProvider(StorageService)
    .useValue(storageMock)
    .compile();

  const app: INestApplication = moduleRef.createNestApplication();
  app.setGlobalPrefix('v1');
  app.use(cookieParser());
  app.useGlobalFilters(new GlobalExceptionFilter());
  await app.init();

  const jwtService = moduleRef.get(JwtService);

  const mockActiveAkun = (role: 'PETUGAS' | 'OPERATOR' | 'KEPALA_SESI') => {
    const map = {
      PETUGAS: {
        id: FIXTURE_IDS.PETUGAS,
        email: 'siti@test.local',
        roleId: 1,
        statusAktif: true,
        deletedAt: null,
        role: { id: 1, namaRole: 'petugas' },
      },
      OPERATOR: {
        id: FIXTURE_IDS.OPERATOR,
        email: 'ahmad@test.local',
        roleId: 2,
        statusAktif: true,
        deletedAt: null,
        role: { id: 2, namaRole: 'Operator' },
      },
      KEPALA_SESI: {
        id: FIXTURE_IDS.KEPALA_SESI,
        email: 'hadi@test.local',
        roleId: 3,
        statusAktif: true,
        deletedAt: null,
        role: { id: 3, namaRole: 'Kepala Sesi' },
      },
    };
    const petugas = map[role];
    prismaMock.masterPetugas.findFirst.mockResolvedValue(petugas);
    return jwtService.sign({
      sub: petugas.id,
      petugasId: petugas.id,
      email: petugas.email,
      roleId: petugas.roleId,
    });
  };

  return { app, prismaMock, mailMock, storageMock, mockActiveAkun };
}
