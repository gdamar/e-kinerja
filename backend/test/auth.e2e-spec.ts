import { INestApplication } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { createTestApp, FIXTURE_IDS } from './helpers/test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

describe('Auth Endpoints (e2e)', () => {
  let app: INestApplication;
  let prismaMock: TestApp['prismaMock'];
  let mailMock: TestApp['mailMock'];
  let mockActiveAkun: TestApp['mockActiveAkun'];

  beforeAll(async () => {
    const setup = await createTestApp();
    app = setup.app;
    prismaMock = setup.prismaMock;
    mailMock = setup.mailMock;
    mockActiveAkun = setup.mockActiveAkun;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('POST /v1/auth/sign-in → 200 and Set-Cookie on valid credentials', async () => {
    const passwordHash = await bcrypt.hash('password123', 4);
    prismaMock.masterPetugas.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.PETUGAS,
      idPhl: 'PHL-001',
      namaPhl: 'Ayu Contoh',
      email: 'ayu@example.test',
      passwordHash,
      roleId: 1,
      statusAktif: true,
      ttdUrl: null,
      deletedAt: null,
      role: { id: 1, namaRole: 'petugas' },
    });
    prismaMock.refreshSession.create.mockResolvedValue({});

    const res = await request(app.getHttpServer())
      .post('/v1/auth/sign-in')
      .send({ email: 'ayu@example.test', password: 'password123' })
      .expect(200);

    expect(res.body.access_token).toBeDefined();
    expect(res.body.user.email).toBe('ayu@example.test');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('POST /v1/auth/sign-in → 401 on invalid credentials', async () => {
    prismaMock.masterPetugas.findFirst.mockResolvedValue(null);

    const res = await request(app.getHttpServer())
      .post('/v1/auth/sign-in')
      .send({ email: 'ayu@example.test', password: 'wrongpassword' })
      .expect(401);

    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('POST /v1/auth/refresh → 401 when refresh cookie is missing', async () => {
    await request(app.getHttpServer()).post('/v1/auth/refresh').expect(401);
  });

  it('POST /v1/auth/sign-out → 204 empty body when Bearer token valid, 401 without token', async () => {
    await request(app.getHttpServer()).post('/v1/auth/sign-out').expect(401);

    const token = mockActiveAkun('PETUGAS');
    prismaMock.refreshSession.updateMany.mockResolvedValue({ count: 1 });

    const res = await request(app.getHttpServer())
      .post('/v1/auth/sign-out')
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    expect(res.text).toBe('');
  });

  it('GET /v1/auth/me → 200 with profile, 401 without token', async () => {
    await request(app.getHttpServer()).get('/v1/auth/me').expect(401);

    const token = mockActiveAkun('PETUGAS');
    prismaMock.masterPetugas.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.PETUGAS,
      idPhl: 'PHL-001',
      namaPhl: 'Ayu Contoh',
      jenisKelamin: 'P',
      nik: '1234567890123456',
      alamat: 'Jl. Contoh 1',
      noTelp: '081234567890',
      email: 'ayu@example.test',
      roleId: 1,
      statusAktif: true,
      ttdUrl: null,
      role: { id: 1, namaRole: 'petugas' },
    });

    const res = await request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.id).toBe(FIXTURE_IDS.PETUGAS);
    expect(res.body.role_code).toBe('PETUGAS');
  });

  it('POST /v1/auth/password/forgot → 202 for known & unknown email, 400 on malformed email', async () => {
    prismaMock.masterPetugas.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.PETUGAS,
      email: 'ayu@example.test',
      namaPhl: 'Ayu Contoh',
    });
    prismaMock.passwordResetToken.create.mockResolvedValue({});

    const knownRes = await request(app.getHttpServer())
      .post('/v1/auth/password/forgot')
      .send({ email: 'ayu@example.test' })
      .expect(202);
    expect(knownRes.body.message).toBe('Jika email terdaftar, link pemulihan akan dikirim.');
    expect(mailMock.sendPasswordResetEmail).toHaveBeenCalledTimes(1);

    prismaMock.masterPetugas.findFirst.mockResolvedValue(null);
    const unknownRes = await request(app.getHttpServer())
      .post('/v1/auth/password/forgot')
      .send({ email: 'unknown@example.test' })
      .expect(202);
    expect(unknownRes.body).toEqual(knownRes.body);
    expect(mailMock.sendPasswordResetEmail).toHaveBeenCalledTimes(1);

    const badRes = await request(app.getHttpServer())
      .post('/v1/auth/password/forgot')
      .send({ email: 'bukan-email' })
      .expect(400);
    expect(badRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /v1/auth/password/reset → 204 on valid token, 401 on expired/used token', async () => {
    prismaMock.passwordResetToken.findUnique.mockResolvedValue({
      id: 'reset-1',
      petugasId: FIXTURE_IDS.PETUGAS,
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      petugas: { deletedAt: null },
    });
    prismaMock.passwordResetToken.update.mockResolvedValue({});
    prismaMock.masterPetugas.update.mockResolvedValue({});
    prismaMock.refreshSession.updateMany.mockResolvedValue({});

    await request(app.getHttpServer())
      .post('/v1/auth/password/reset')
      .send({
        token: 'raw-token',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123',
      })
      .expect(204);

    prismaMock.passwordResetToken.findUnique.mockResolvedValue({
      id: 'reset-1',
      usedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      petugas: { deletedAt: null },
    });

    await request(app.getHttpServer())
      .post('/v1/auth/password/reset')
      .send({
        token: 'raw-token',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123',
      })
      .expect(401);
  });

  it('PATCH /v1/auth/password → 204 on valid current password, 401 on wrong current password', async () => {
    const token = mockActiveAkun('PETUGAS');
    const currentHash = await bcrypt.hash('oldpass123', 4);

    prismaMock.masterPetugas.findFirst
      .mockResolvedValueOnce({
        id: FIXTURE_IDS.PETUGAS,
        email: 'ayu@example.test',
        roleId: 1,
        statusAktif: true,
        deletedAt: null,
        role: { namaRole: 'petugas' },
      })
      .mockResolvedValueOnce({
        id: FIXTURE_IDS.PETUGAS,
        passwordHash: currentHash,
        deletedAt: null,
      });
    prismaMock.masterPetugas.update.mockResolvedValue({});
    prismaMock.refreshSession.updateMany.mockResolvedValue({});

    await request(app.getHttpServer())
      .patch('/v1/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'oldpass123',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      })
      .expect(204);

    prismaMock.masterPetugas.findFirst
      .mockResolvedValueOnce({
        id: FIXTURE_IDS.PETUGAS,
        email: 'ayu@example.test',
        roleId: 1,
        statusAktif: true,
        deletedAt: null,
        role: { namaRole: 'petugas' },
      })
      .mockResolvedValueOnce({
        id: FIXTURE_IDS.PETUGAS,
        passwordHash: currentHash,
        deletedAt: null,
      });

    await request(app.getHttpServer())
      .patch('/v1/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'wrongpass',
        newPassword: 'newpass123',
        confirmPassword: 'newpass123',
      })
      .expect(401);
  });
});
