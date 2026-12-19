import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, FIXTURE_IDS } from './helpers/test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

describe('Dashboard, Roles, Petugas & Admin Akun (e2e)', () => {
  let app: INestApplication;
  let prismaMock: TestApp['prismaMock'];
  let mockActiveAkun: TestApp['mockActiveAkun'];

  beforeAll(async () => {
    const setup = await createTestApp();
    app = setup.app;
    prismaMock = setup.prismaMock;
    mockActiveAkun = setup.mockActiveAkun;
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('GET /v1/dashboard/stats → 200 for authenticated user, 401 unauthenticated', async () => {
    await request(app.getHttpServer()).get('/v1/dashboard/stats').expect(401);

    const token = mockActiveAkun('OPERATOR');
    prismaMock.tugasHeader.findMany.mockResolvedValue([
      { statusTugas: 'Menunggu' },
      { statusTugas: 'Proses' },
      { statusTugas: 'Selesai' },
    ]);

    const res = await request(app.getHttpServer())
      .get('/v1/dashboard/stats?date=2026-12-17')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toEqual({ total: 3, menunggu: 1, proses: 1, selesai: 1 });
  });

  it('GET /v1/roles → 200 with mapped role_code', async () => {
    const token = mockActiveAkun('PETUGAS');
    prismaMock.role.findMany.mockResolvedValue([
      { id: 1, namaRole: 'petugas', createdAt: new Date() },
      { id: 2, namaRole: 'Operator', createdAt: new Date() },
    ]);

    const res = await request(app.getHttpServer())
      .get('/v1/roles')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body[0].role_code).toBe('PETUGAS');
    expect(res.body[1].role_code).toBe('OPERATOR');
  });

  it('GET /v1/petugas → 403 for Petugas, 200 for Operator', async () => {
    const petugasToken = mockActiveAkun('PETUGAS');
    await request(app.getHttpServer())
      .get('/v1/petugas')
      .set('Authorization', `Bearer ${petugasToken}`)
      .expect(403);

    const opToken = mockActiveAkun('OPERATOR');
    prismaMock.masterPetugas.findMany.mockResolvedValue([]);
    await request(app.getHttpServer())
      .get('/v1/petugas')
      .set('Authorization', `Bearer ${opToken}`)
      .expect(200);
  });

  it('PUT /v1/petugas/:id/signature → 200 for owner, 403 for another user', async () => {
    const token = mockActiveAkun('PETUGAS');

    await request(app.getHttpServer())
      .put(`/v1/petugas/${FIXTURE_IDS.OPERATOR}/signature`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ttd_url: 'https://storage.example.test/tanda-tangan/sig.png' })
      .expect(403);

    prismaMock.masterPetugas.update.mockResolvedValue({
      id: FIXTURE_IDS.PETUGAS,
      ttdUrl: 'https://storage.example.test/tanda-tangan/sig.png',
      role: { id: 1, namaRole: 'petugas' },
    });

    const res = await request(app.getHttpServer())
      .put(`/v1/petugas/${FIXTURE_IDS.PETUGAS}/signature`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ttd_url: 'https://storage.example.test/tanda-tangan/sig.png' })
      .expect(200);

    expect(res.body.ttd_url).toBe('https://storage.example.test/tanda-tangan/sig.png');
  });

  it('DELETE /v1/petugas/:id & DELETE /v1/akun/:id → 204 empty body', async () => {
    const opToken = mockActiveAkun('OPERATOR');

    prismaMock.masterPetugas.findFirst
      .mockResolvedValueOnce({
        id: FIXTURE_IDS.OPERATOR,
        email: 'operator@example.test',
        roleId: 2,
        statusAktif: true,
        deletedAt: null,
        role: { id: 2, namaRole: 'Operator' },
      })
      .mockResolvedValueOnce({ id: FIXTURE_IDS.PETUGAS })
      .mockResolvedValueOnce({
        id: FIXTURE_IDS.OPERATOR,
        email: 'operator@example.test',
        roleId: 2,
        statusAktif: true,
        deletedAt: null,
        role: { id: 2, namaRole: 'Operator' },
      })
      .mockResolvedValueOnce({ id: FIXTURE_IDS.PETUGAS });
    prismaMock.masterPetugas.update.mockResolvedValue({});

    const delPetugas = await request(app.getHttpServer())
      .delete(`/v1/petugas/${FIXTURE_IDS.PETUGAS}`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(204);
    expect(delPetugas.text).toBe('');

    prismaMock.masterPetugas.update.mockResolvedValue({});
    prismaMock.refreshSession.updateMany.mockResolvedValue({});
    const delAcc = await request(app.getHttpServer())
      .delete(`/v1/akun/${FIXTURE_IDS.PETUGAS}`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(204);
    expect(delAcc.text).toBe('');
  });

  it('POST /v1/akun/:id/password-reset → 204 empty body', async () => {
    const opToken = mockActiveAkun('OPERATOR');
    prismaMock.masterPetugas.update.mockResolvedValue({});
    prismaMock.refreshSession.updateMany.mockResolvedValue({});

    const res = await request(app.getHttpServer())
      .post(`/v1/akun/${FIXTURE_IDS.PETUGAS}/password-reset`)
      .set('Authorization', `Bearer ${opToken}`)
      .send({ new_password: 'newpassword123' })
      .expect(204);

    expect(res.text).toBe('');
  });
});
