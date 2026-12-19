import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, FIXTURE_IDS } from './helpers/test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

describe('Tugas & Cuti Endpoints (e2e)', () => {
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

  it('POST /v1/tugas → 201 for Kepala Sesi, 403 for Petugas/Operator, 400 on empty petugas_ids', async () => {
    const petugasToken = mockActiveAkun('PETUGAS');
    await request(app.getHttpServer())
      .post('/v1/tugas')
      .set('Authorization', `Bearer ${petugasToken}`)
      .send({
        judul_tugas: 'Perbaikan saluran',
        tanggal_tugas: '2026-12-18',
        petugas_ids: [FIXTURE_IDS.PETUGAS],
      })
      .expect(403);

    const kepalaToken = mockActiveAkun('KEPALA_SESI');
    await request(app.getHttpServer())
      .post('/v1/tugas')
      .set('Authorization', `Bearer ${kepalaToken}`)
      .send({
        judul_tugas: 'Perbaikan saluran',
        tanggal_tugas: '2026-12-18',
        petugas_ids: [],
      })
      .expect(400);

    prismaMock.tugasHeader.create.mockResolvedValue({
      id: FIXTURE_IDS.TUGAS,
      judulTugas: 'Perbaikan saluran',
      statusTugas: 'Menunggu',
    });
    prismaMock.tugasPetugas.createMany.mockResolvedValue({ count: 1 });

    const res = await request(app.getHttpServer())
      .post('/v1/tugas')
      .set('Authorization', `Bearer ${kepalaToken}`)
      .send({
        judul_tugas: 'Perbaikan saluran',
        tanggal_tugas: '2026-12-18',
        petugas_ids: [FIXTURE_IDS.PETUGAS],
      })
      .expect(201);

    expect(res.body.id).toBe(FIXTURE_IDS.TUGAS);
  });

  it('GET /v1/tugas/:id → 404 if Petugas not assigned', async () => {
    const petugasToken = mockActiveAkun('PETUGAS');
    prismaMock.tugasHeader.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.TUGAS,
      idPetugas: FIXTURE_IDS.OPERATOR,
      assignments: [],
      logs: [],
    });

    await request(app.getHttpServer())
      .get(`/v1/tugas/${FIXTURE_IDS.TUGAS}`)
      .set('Authorization', `Bearer ${petugasToken}`)
      .expect(404);
  });

  it('POST /v1/tugas/:id/logs → 409 when tugas date is not today, 201 when today', async () => {
    const petugasToken = mockActiveAkun('PETUGAS');
    prismaMock.tugasHeader.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.TUGAS,
      idPetugas: FIXTURE_IDS.PETUGAS,
      tanggalTugas: new Date('2020-01-01'),
      assignments: [{ idPetugas: FIXTURE_IDS.PETUGAS }],
    });

    await request(app.getHttpServer())
      .post(`/v1/tugas/${FIXTURE_IDS.TUGAS}/logs`)
      .set('Authorization', `Bearer ${petugasToken}`)
      .send({
        tahapan: 'Dalam pengerjaan',
        latitude: -6.2,
        longitude: 106.8,
        deskripsi: 'Sedang dikerjakan',
        url_foto: ['https://storage.example.test/tugas-foto/1.jpg'],
      })
      .expect(409);

    const today = new Date().toISOString().slice(0, 10);
    prismaMock.tugasHeader.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.TUGAS,
      idPetugas: FIXTURE_IDS.PETUGAS,
      tanggalTugas: new Date(today),
      assignments: [{ idPetugas: FIXTURE_IDS.PETUGAS }],
    });
    prismaMock.tugasLog.create.mockResolvedValue({
      id: FIXTURE_IDS.TUGAS_LOG,
      idTugas: FIXTURE_IDS.TUGAS,
      idPetugas: FIXTURE_IDS.PETUGAS,
      urlFoto: ['https://storage.example.test/tugas-foto/1.jpg'],
      createdAt: new Date(),
    });
    prismaMock.tugasPetugas.upsert.mockResolvedValue({});
    prismaMock.tugasPetugas.findMany.mockResolvedValue([{ statusTugas: 'Proses' }]);
    prismaMock.tugasHeader.update.mockResolvedValue({});

    const res = await request(app.getHttpServer())
      .post(`/v1/tugas/${FIXTURE_IDS.TUGAS}/logs`)
      .set('Authorization', `Bearer ${petugasToken}`)
      .send({
        tahapan: 'Dalam pengerjaan',
        latitude: -6.2,
        longitude: 106.8,
        deskripsi: 'Sedang dikerjakan',
        url_foto: ['https://storage.example.test/tugas-foto/1.jpg'],
      })
      .expect(201);

    expect(res.body.id).toBe(FIXTURE_IDS.TUGAS_LOG);
  });

  it('GET /v1/cuti/quota → 200 for Petugas, 403 for Operator', async () => {
    const opToken = mockActiveAkun('OPERATOR');
    await request(app.getHttpServer())
      .get('/v1/cuti/quota')
      .set('Authorization', `Bearer ${opToken}`)
      .expect(403);

    const petugasToken = mockActiveAkun('PETUGAS');
    prismaMock.cuti.findMany.mockResolvedValue([
      { tglMulai: new Date('2026-12-01'), tglSelesai: new Date('2026-12-02') },
    ]);

    const res = await request(app.getHttpServer())
      .get('/v1/cuti/quota?year=2026')
      .set('Authorization', `Bearer ${petugasToken}`)
      .expect(200);

    expect(res.body).toEqual({ tahun: 2026, total: 12, used: 2, remaining: 10 });
  });

  it('PATCH /v1/cuti/:id/decision → 409 when already decided', async () => {
    const opToken = mockActiveAkun('OPERATOR');
    prismaMock.cuti.findUnique.mockResolvedValue({
      id: FIXTURE_IDS.CUTI,
      statusApproval: 'Disetujui',
    });

    await request(app.getHttpServer())
      .patch(`/v1/cuti/${FIXTURE_IDS.CUTI}/decision`)
      .set('Authorization', `Bearer ${opToken}`)
      .send({ status_approval: 'Disetujui' })
      .expect(409);
  });
});
