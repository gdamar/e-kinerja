import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, FIXTURE_IDS } from './helpers/test-app';

type TestApp = Awaited<ReturnType<typeof createTestApp>>;

describe('Penilaian, Banding, Laporan & PDF Endpoints (e2e)', () => {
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

  it('POST /v1/penilaian → 409 on duplicate period, 201 on valid create', async () => {
    const opToken = mockActiveAkun('OPERATOR');

    prismaMock.penilaian.findFirst.mockResolvedValue({ id: FIXTURE_IDS.PENILAIAN });
    await request(app.getHttpServer())
      .post('/v1/penilaian')
      .set('Authorization', `Bearer ${opToken}`)
      .send({
        id_petugas: FIXTURE_IDS.PETUGAS,
        periode_bulan: 12,
        periode_tahun: 2026,
        skor_displin_kehadiran: 80,
        skor_tanggung_jawab: 85,
        skor_kepatuhan: 90,
      })
      .expect(409);

    prismaMock.penilaian.findFirst.mockResolvedValue(null);
    prismaMock.penilaian.create.mockResolvedValue({
      id: FIXTURE_IDS.PENILAIAN,
      totalNilai: 85,
    });

    const res = await request(app.getHttpServer())
      .post('/v1/penilaian')
      .set('Authorization', `Bearer ${opToken}`)
      .send({
        id_petugas: FIXTURE_IDS.PETUGAS,
        periode_bulan: 12,
        periode_tahun: 2026,
        skor_displin_kehadiran: 80,
        skor_tanggung_jawab: 85,
        skor_kepatuhan: 90,
      })
      .expect(201);

    expect(res.body.id).toBe(FIXTURE_IDS.PENILAIAN);
  });

  it('POST /v1/banding/:id/approve → 200 atomic update, 409 if already reviewed', async () => {
    const opToken = mockActiveAkun('OPERATOR');

    prismaMock.penilaianBanding.findUnique.mockResolvedValue({
      id: FIXTURE_IDS.BANDING,
      idPenilaian: FIXTURE_IDS.PENILAIAN,
      status: 'Menunggu',
    });
    prismaMock.penilaianBanding.update.mockResolvedValue({
      id: FIXTURE_IDS.BANDING,
      status: 'Disetujui',
    });
    prismaMock.penilaian.update.mockResolvedValue({});

    const res = await request(app.getHttpServer())
      .post(`/v1/banding/${FIXTURE_IDS.BANDING}/approve`)
      .set('Authorization', `Bearer ${opToken}`)
      .send({
        catatan_operator: 'Disetujui setelah verifikasi',
        skor_displin_kehadiran: 90,
        skor_tanggung_jawab: 90,
        skor_kepatuhan: 90,
      })
      .expect(200);

    expect(res.body.status).toBe('Disetujui');

    prismaMock.penilaianBanding.findUnique.mockResolvedValue({
      id: FIXTURE_IDS.BANDING,
      status: 'Disetujui',
    });
    await request(app.getHttpServer())
      .post(`/v1/banding/${FIXTURE_IDS.BANDING}/approve`)
      .set('Authorization', `Bearer ${opToken}`)
      .send({
        catatan_operator: 'Disetujui ulang',
        skor_displin_kehadiran: 90,
        skor_tanggung_jawab: 90,
        skor_kepatuhan: 90,
      })
      .expect(409);
  });

  it('PUT /v1/laporan/template-config → 403 for Operator, 200 for Kepala Sesi', async () => {
    const opToken = mockActiveAkun('OPERATOR');
    await request(app.getHttpServer())
      .put('/v1/laporan/template-config')
      .set('Authorization', `Bearer ${opToken}`)
      .send({ nama_lurah: 'Budi', nip_lurah: '19800101' })
      .expect(403);

    const kepalaToken = mockActiveAkun('KEPALA_SESI');
    prismaMock.laporanTemplateConfig.findFirst.mockResolvedValue(null);
    prismaMock.laporanTemplateConfig.create.mockResolvedValue({
      id: 'cfg-1',
      namaLurah: 'Budi',
      nipLurah: '19800101',
    });

    const res = await request(app.getHttpServer())
      .put('/v1/laporan/template-config')
      .set('Authorization', `Bearer ${kepalaToken}`)
      .send({ nama_lurah: 'Budi', nip_lurah: '19800101' })
      .expect(200);

    expect(res.body.namaLurah).toBe('Budi');
  });

  it('DELETE /v1/laporan/:id → 204 when pending, 409 when approved', async () => {
    const opToken = mockActiveAkun('OPERATOR');

    prismaMock.laporanHeader.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.LAPORAN,
      status: 'menunggu',
    });
    prismaMock.laporanHeader.update.mockResolvedValue({});

    const res = await request(app.getHttpServer())
      .delete(`/v1/laporan/${FIXTURE_IDS.LAPORAN}`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(204);
    expect(res.text).toBe('');

    prismaMock.laporanHeader.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.LAPORAN,
      status: 'disetujui',
    });
    await request(app.getHttpServer())
      .delete(`/v1/laporan/${FIXTURE_IDS.LAPORAN}`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(409);
  });

  it('GET /v1/laporan/:id/pdf → 200 PDF stream with headers, 400 invalid disposition, 403 Petugas', async () => {
    const petugasToken = mockActiveAkun('PETUGAS');
    await request(app.getHttpServer())
      .get(`/v1/laporan/${FIXTURE_IDS.LAPORAN}/pdf`)
      .set('Authorization', `Bearer ${petugasToken}`)
      .expect(403);

    const opToken = mockActiveAkun('OPERATOR');
    await request(app.getHttpServer())
      .get(`/v1/laporan/${FIXTURE_IDS.LAPORAN}/pdf?disposition=invalid`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(400);

    prismaMock.laporanHeader.findFirst.mockResolvedValue({
      id: FIXTURE_IDS.LAPORAN,
      jenisLaporan: 'harian',
      kelurahan: 'Kelurahan Contoh',
      tanggalLaporan: new Date('2026-12-17'),
      periodeAkhir: null,
      status: 'menunggu',
      operator: { id: FIXTURE_IDS.OPERATOR, namaPhl: 'Operator Contoh', ttdUrl: null },
      kepalaSeksi: null,
      items: [
        {
          nomorUrut: 1,
          keterangan: 'Selesai',
          tugas: { judulTugas: 'Perbaikan saluran' },
        },
      ],
    });
    prismaMock.laporanTemplateConfig.findFirst.mockResolvedValue({
      namaLurah: 'Lurah Contoh',
      nipLurah: '19800101',
    });

    const pdfRes = await request(app.getHttpServer())
      .get(`/v1/laporan/${FIXTURE_IDS.LAPORAN}/pdf?disposition=attachment`)
      .set('Authorization', `Bearer ${opToken}`)
      .expect(200);

    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.headers['cache-control']).toBe('private, no-store');
    expect(pdfRes.headers['content-disposition']).toContain('attachment; filename="laporan-harian-2026-12-17.pdf"');
    expect(pdfRes.body.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
