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
import { RoleCode } from '../common/constants/roles';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createTugasLogSchema,
  createTugasSchema,
  TugasService,
} from '../services/tugas.service';
import type { CreateTugasInput, CreateTugasLogInput } from '../services/tugas.service';

@ApiTags('Tugas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tugas')
export class TugasController {
  constructor(private readonly tugasService: TugasService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.tugasService.findAll(user);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.tugasService.findOne(id, user);
  }

  @Roles(RoleCode.KEPALA_SESI)
  @Post()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['judul_tugas', 'tanggal_tugas', 'petugas_ids'],
      properties: {
        judul_tugas: { type: 'string', minLength: 1, maxLength: 255 },
        alamat: { type: 'string', nullable: true },
        latitude: { type: 'number', nullable: true, minimum: -90, maximum: 90 },
        longitude: { type: 'number', nullable: true, minimum: -180, maximum: 180 },
        tanggal_tugas: { type: 'string', format: 'date' },
        kode: { type: 'string', nullable: true, enum: ['1', '2', '3', '4', '5', '6'] },
        sumber_informasi: { type: 'string', nullable: true },
        kondisi_lapangan_url: { type: 'string', nullable: true, format: 'uri' },
        petugas_ids: { type: 'array', minItems: 1, items: { type: 'string', format: 'uuid' } },
      },
    },
  })
  create(@Body(new ZodValidationPipe(createTugasSchema)) body: CreateTugasInput) {
    return this.tugasService.create(body);
  }

  @Roles(RoleCode.KEPALA_SESI)
  @Patch(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      properties: {
        judul_tugas: { type: 'string', minLength: 1, maxLength: 255 },
        alamat: { type: 'string', nullable: true },
        latitude: { type: 'number', nullable: true },
        longitude: { type: 'number', nullable: true },
        tanggal_tugas: { type: 'string', format: 'date' },
        kode: { type: 'string', nullable: true, enum: ['1', '2', '3', '4', '5', '6'] },
        sumber_informasi: { type: 'string', nullable: true },
        kondisi_lapangan_url: { type: 'string', nullable: true, format: 'uri' },
        petugas_ids: { type: 'array', minItems: 1, items: { type: 'string', format: 'uuid' } },
      },
    },
  })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(createTugasSchema.partial())) body: Partial<CreateTugasInput>,
  ) {
    return this.tugasService.update(id, body);
  }

  @Roles(RoleCode.KEPALA_SESI)
  @Delete(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.tugasService.remove(id);
  }

  @Roles(RoleCode.PETUGAS)
  @Post(':id/logs')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['tahapan', 'latitude', 'longitude', 'deskripsi', 'url_foto'],
      properties: {
        tahapan: { type: 'string', enum: ['Sebelum pengerjaan', 'Dalam pengerjaan', 'Setelah pengerjaan'] },
        latitude: { type: 'number', minimum: -90, maximum: 90 },
        longitude: { type: 'number', minimum: -180, maximum: 180 },
        deskripsi: { type: 'string', minLength: 1 },
        url_foto: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'string', format: 'uri' } },
      },
    },
  })
  addLog(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createTugasLogSchema)) body: CreateTugasLogInput,
  ) {
    return this.tugasService.addLog(id, user, body);
  }
}
