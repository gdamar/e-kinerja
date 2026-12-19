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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { RoleCode } from '../common/constants/roles';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  approveBandingSchema,
  createBandingSchema,
  createPenilaianSchema,
  PenilaianService,
  rejectBandingSchema,
  updatePenilaianSchema,
} from '../services/penilaian.service';

@ApiTags('Penilaian & Banding')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class PenilaianController {
  constructor(private readonly penilaianService: PenilaianService) {}

  @Get('penilaian')
  findAllPenilaian(@CurrentUser() user: AuthenticatedUser) {
    return this.penilaianService.findAllPenilaian(user);
  }

  @Roles(RoleCode.OPERATOR)
  @Post('penilaian')
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['id_petugas', 'periode_bulan', 'periode_tahun', 'skor_displin_kehadiran', 'skor_tanggung_jawab', 'skor_kepatuhan'],
      properties: {
        id_petugas: { type: 'string', format: 'uuid' },
        periode_bulan: { type: 'integer', minimum: 1, maximum: 12 },
        periode_tahun: { type: 'integer', minimum: 2000, maximum: 2100 },
        skor_displin_kehadiran: { type: 'number', minimum: 0, maximum: 100 },
        skor_tanggung_jawab: { type: 'number', minimum: 0, maximum: 100 },
        skor_kepatuhan: { type: 'number', minimum: 0, maximum: 100 },
        catatan: { type: 'string', nullable: true },
      },
    },
  })
  createPenilaian(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPenilaianSchema)) body: z.infer<typeof createPenilaianSchema>,
  ) {
    return this.penilaianService.createPenilaian(user, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Patch('penilaian/:id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      properties: {
        skor_displin_kehadiran: { type: 'number', minimum: 0, maximum: 100 },
        skor_tanggung_jawab: { type: 'number', minimum: 0, maximum: 100 },
        skor_kepatuhan: { type: 'number', minimum: 0, maximum: 100 },
        catatan: { type: 'string', nullable: true },
      },
    },
  })
  updatePenilaian(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(updatePenilaianSchema)) body: z.infer<typeof updatePenilaianSchema>,
  ) {
    return this.penilaianService.updatePenilaian(id, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Delete('penilaian/:id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  removePenilaian(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.penilaianService.removePenilaian(id);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Get('banding')
  findAllBanding(@CurrentUser() user: AuthenticatedUser) {
    return this.penilaianService.findAllBanding(user);
  }

  @Get('penilaian/:id/banding')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  findBandingByReview(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.penilaianService.findBandingByReview(id, user);
  }

  @Roles(RoleCode.PETUGAS)
  @Post('penilaian/:id/banding')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['catatan_petugas'],
      properties: {
        catatan_petugas: { type: 'string', minLength: 1 },
        lampiran_url: { type: 'string', nullable: true, format: 'uri' },
      },
    },
  })
  createBanding(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createBandingSchema)) body: z.infer<typeof createBandingSchema>,
  ) {
    return this.penilaianService.createBanding(id, user, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Post('banding/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['skor_displin_kehadiran', 'skor_tanggung_jawab', 'skor_kepatuhan', 'catatan_operator'],
      properties: {
        skor_displin_kehadiran: { type: 'number', minimum: 0, maximum: 100 },
        skor_tanggung_jawab: { type: 'number', minimum: 0, maximum: 100 },
        skor_kepatuhan: { type: 'number', minimum: 0, maximum: 100 },
        catatan_operator: { type: 'string', minLength: 1 },
      },
    },
  })
  approveBanding(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(approveBandingSchema)) body: z.infer<typeof approveBandingSchema>,
  ) {
    return this.penilaianService.approveBanding(id, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Post('banding/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['catatan_operator'],
      properties: { catatan_operator: { type: 'string', minLength: 1 } },
    },
  })
  rejectBanding(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(rejectBandingSchema)) body: z.infer<typeof rejectBandingSchema>,
  ) {
    return this.penilaianService.rejectBanding(id, body);
  }
}
