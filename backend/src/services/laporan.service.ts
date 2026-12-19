import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JenisLaporanEnum, Prisma, StatusLaporanEnum } from '@prisma/client';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from './prisma.service';

export const laporanItemInputSchema = z.object({
  id_tugas: z.string().uuid(),
  id_tugas_log: z.string().uuid().optional().nullable(),
  nomor_urut: z.number().int().positive(),
  foto_proses_url: z.array(z.string().url()).optional().nullable(),
  keterangan: z.string().optional().nullable(),
});

export const createLaporanSchema = z.object({
  jenis_laporan: z.enum(['harian', 'trimester']),
  kelurahan: z.string().min(1, 'Kelurahan wajib diisi'),
  tanggal_laporan: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periode_akhir: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  items: z.array(laporanItemInputSchema).min(1, 'Minimal 1 item tugas wajib dipilih'),
});

export const updateTemplateConfigSchema = z.object({
  nama_lurah: z.string().min(1, 'Nama lurah wajib diisi'),
  nip_lurah: z.string().min(1, 'NIP lurah wajib diisi'),
});

export const pdfDispositionSchema = z.object({
  disposition: z.enum(['inline', 'attachment']).default('inline'),
});

@Injectable()
export class LaporanService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.laporanHeader.findMany({
      where: { deletedAt: null },
      include: {
        operator: { select: { id: true, namaPhl: true } },
        kepalaSeksi: { select: { id: true, namaPhl: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findTugasCandidates(startDate?: string, endDate?: string) {
    const where: Prisma.TugasHeaderWhereInput = { deletedAt: null };
    if (startDate || endDate) {
      where.tanggalTugas = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    return this.prisma.tugasHeader.findMany({
      where,
      include: {
        logs: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: [{ tanggalTugas: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async getTemplateConfig() {
    return this.prisma.laporanTemplateConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    });
  }

  async updateTemplateConfig(
    user: AuthenticatedUser,
    input: z.infer<typeof updateTemplateConfigSchema>,
  ) {
    const existing = await this.prisma.laporanTemplateConfig.findFirst();
    if (existing) {
      return this.prisma.laporanTemplateConfig.update({
        where: { id: existing.id },
        data: {
          namaLurah: input.nama_lurah,
          nipLurah: input.nip_lurah,
          updatedBy: user.petugasId,
        },
      });
    }
    return this.prisma.laporanTemplateConfig.create({
      data: {
        namaLurah: input.nama_lurah,
        nipLurah: input.nip_lurah,
        updatedBy: user.petugasId,
      },
    });
  }

  async findOne(id: string) {
    const laporan = await this.prisma.laporanHeader.findFirst({
      where: { id, deletedAt: null },
      include: {
        operator: { select: { id: true, namaPhl: true, ttdUrl: true } },
        kepalaSeksi: { select: { id: true, namaPhl: true, ttdUrl: true } },
        items: {
          orderBy: { nomorUrut: 'asc' },
          include: {
            tugas: true,
            tugasLog: true,
          },
        },
      },
    });
    if (!laporan) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Laporan tidak ditemukan' });
    }
    return laporan;
  }

  async create(user: AuthenticatedUser, input: z.infer<typeof createLaporanSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const header = await tx.laporanHeader.create({
        data: {
          jenisLaporan:
            input.jenis_laporan === 'harian'
              ? JenisLaporanEnum.harian
              : JenisLaporanEnum.trimester,
          kelurahan: input.kelurahan,
          tanggalLaporan: new Date(input.tanggal_laporan),
          periodeAkhir: input.periode_akhir ? new Date(input.periode_akhir) : null,
          status: StatusLaporanEnum.menunggu,
          idOperator: user.petugasId,
        },
      });

      await tx.laporanItem.createMany({
        data: input.items.map((item) => ({
          idLaporan: header.id,
          idTugas: item.id_tugas,
          idTugasLog: item.id_tugas_log ?? null,
          nomorUrut: item.nomor_urut,
          fotoProsesUrl: item.foto_proses_url ?? [],
          keterangan: item.keterangan ?? null,
        })),
      });

      return header;
    });
  }

  async update(id: string, input: Partial<z.infer<typeof createLaporanSchema>>) {
    const existing = await this.prisma.laporanHeader.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Laporan tidak ditemukan' });
    }
    if (existing.status === StatusLaporanEnum.disetujui) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Laporan sudah disetujui sebelumnya',
      });
    }
    if (existing.status !== StatusLaporanEnum.menunggu) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Laporan yang sudah disetujui tidak dapat diubah',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const header = await tx.laporanHeader.update({
        where: { id },
        data: {
          ...(input.kelurahan !== undefined ? { kelurahan: input.kelurahan } : {}),
          ...(input.tanggal_laporan !== undefined
            ? { tanggalLaporan: new Date(input.tanggal_laporan) }
            : {}),
          ...(input.periode_akhir !== undefined
            ? { periodeAkhir: input.periode_akhir ? new Date(input.periode_akhir) : null }
            : {}),
        },
      });

      if (input.items) {
        await tx.laporanItem.deleteMany({ where: { idLaporan: id } });
        await tx.laporanItem.createMany({
          data: input.items.map((item) => ({
            idLaporan: id,
            idTugas: item.id_tugas,
            idTugasLog: item.id_tugas_log ?? null,
            nomorUrut: item.nomor_urut,
            fotoProsesUrl: item.foto_proses_url ?? [],
            keterangan: item.keterangan ?? null,
          })),
        });
      }

      return header;
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.laporanHeader.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Laporan tidak ditemukan' });
    }
    if (existing.status === StatusLaporanEnum.disetujui) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Laporan sudah disetujui sebelumnya',
      });
    }
    if (existing.status !== StatusLaporanEnum.menunggu) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Hanya laporan berstatus menunggu yang dapat dihapus',
      });
    }

    await this.prisma.laporanHeader.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Laporan berhasil dihapus' };
  }

  async approve(id: string, user: AuthenticatedUser) {
    const existing = await this.prisma.laporanHeader.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Laporan tidak ditemukan' });
    }
    if (existing.status === StatusLaporanEnum.disetujui) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Laporan sudah disetujui sebelumnya',
      });
    }

    return this.prisma.laporanHeader.update({
      where: { id },
      data: {
        status: StatusLaporanEnum.disetujui,
        idKepalaSeksi: user.petugasId,
        approvedAt: new Date(),
      },
    });
  }

  async generatePdf(id: string): Promise<{ buffer: Buffer; filename: string }> {
    const laporan = await this.findOne(id);
    const config = await this.getTemplateConfig();

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const title =
        laporan.jenisLaporan === JenisLaporanEnum.harian
          ? 'LAPORAN KINERJA HARIAN'
          : 'LAPORAN KINERJA TRIMESTER';

      doc.fontSize(14).font('Helvetica-Bold').text(title, { align: 'center' });
      doc.fontSize(11).font('Helvetica').text(`Kelurahan: ${laporan.kelurahan}`, { align: 'center' });
      doc.text(
        `Tanggal: ${laporan.tanggalLaporan.toISOString().slice(0, 10)}${
          laporan.periodeAkhir ? ` s/d ${laporan.periodeAkhir.toISOString().slice(0, 10)}` : ''
        }`,
        { align: 'center' },
      );
      doc.moveDown();

      for (const item of laporan.items) {
        doc
          .fontSize(10)
          .font('Helvetica-Bold')
          .text(`${item.nomorUrut}. ${item.tugas.judulTugas}`);
        if (item.keterangan) {
          doc.font('Helvetica').text(`   Keterangan: ${item.keterangan}`);
        }
        doc.moveDown(0.5);
      }

      doc.moveDown(2);
      doc.fontSize(10).text(`Operator: ${laporan.operator.namaPhl}`);
      doc.text(
        `Kepala Seksi: ${laporan.kepalaSeksi?.namaPhl ?? '(Belum disetujui)'}`,
      );
      if (config) {
        doc.text(`Lurah: ${config.namaLurah} (NIP: ${config.nipLurah})`);
      }

      doc.end();
    });

    const filename = `laporan-${laporan.jenisLaporan}-${laporan.tanggalLaporan.toISOString().slice(0, 10)}.pdf`;
    return { buffer, filename };
  }
}
