import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { RoleCode } from '../common/constants/roles';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createLaporanSchema,
  pdfDispositionSchema,
  LaporanService,
  updateTemplateConfigSchema,
} from '../services/laporan.service';

@ApiTags('Laporan')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('laporan')
export class LaporanController {
  constructor(private readonly laporanService: LaporanService) {}

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Get()
  findAll() {
    return this.laporanService.findAll();
  }

  @Roles(RoleCode.OPERATOR)
  @Get('tugas-candidates')
  @ApiQuery({ name: 'start_date', required: false, type: String, format: 'date' })
  @ApiQuery({ name: 'end_date', required: false, type: String, format: 'date' })
  findTugasCandidates(
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    return this.laporanService.findTugasCandidates(startDate, endDate);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Get('template-config')
  getTemplateConfig() {
    return this.laporanService.getTemplateConfig();
  }

  @Roles(RoleCode.KEPALA_SESI)
  @Put('template-config')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['nama_lurah', 'nip_lurah'],
      properties: {
        nama_lurah: { type: 'string', minLength: 1 },
        nip_lurah: { type: 'string', minLength: 1 },
      },
    },
  })
  updateTemplateConfig(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateTemplateConfigSchema))
    body: z.infer<typeof updateTemplateConfigSchema>,
  ) {
    return this.laporanService.updateTemplateConfig(user, body);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.laporanService.findOne(id);
  }

  @Roles(RoleCode.OPERATOR)
  @Post()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['jenis_laporan', 'kelurahan', 'tanggal_laporan', 'items'],
      properties: {
        jenis_laporan: { type: 'string', enum: ['harian', 'trimester'] },
        kelurahan: { type: 'string', minLength: 1 },
        tanggal_laporan: { type: 'string', format: 'date' },
        periode_akhir: { type: 'string', nullable: true, format: 'date' },
        items: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            required: ['id_tugas', 'nomor_urut'],
            properties: {
              id_tugas: { type: 'string', format: 'uuid' },
              id_tugas_log: { type: 'string', nullable: true, format: 'uuid' },
              nomor_urut: { type: 'integer', minimum: 1 },
              foto_proses_url: { type: 'string', nullable: true },
              keterangan: { type: 'string', nullable: true },
            },
          },
        },
      },
    },
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createLaporanSchema)) body: z.infer<typeof createLaporanSchema>,
  ) {
    return this.laporanService.create(user, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Patch(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({ required: true, description: 'Same payload as create laporan.' })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(createLaporanSchema.partial()))
    body: Partial<z.infer<typeof createLaporanSchema>>,
  ) {
    return this.laporanService.update(id, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Delete(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.laporanService.remove(id);
  }

  @Roles(RoleCode.KEPALA_SESI)
  @Post(':id/approve')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @HttpCode(HttpStatus.OK)
  approve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.laporanService.approve(id, user);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Get(':id/pdf')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiQuery({ name: 'disposition', required: false, enum: ['inline', 'attachment'], example: 'inline' })
  async downloadPdf(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query(new ZodValidationPipe(pdfDispositionSchema))
    query: z.infer<typeof pdfDispositionSchema>,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.laporanService.generatePdf(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      `${query.disposition}; filename="${filename}"`,
    );
    res.send(buffer);
  }
}
