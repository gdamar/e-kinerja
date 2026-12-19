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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { petugasFormSchema } from '../../spec/schemas/petugas.schemas';
import type { PetugasFormInput } from '../../spec/schemas/petugas.schemas';
import { RoleCode } from '../common/constants/roles';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PetugasService } from '../services/petugas.service';

@ApiTags('Petugas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('petugas')
export class PetugasController {
  constructor(private readonly petugasService: PetugasService) {}

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Get()
  @ApiQuery({ name: 'role_id', required: false, type: Number })
  @ApiQuery({ name: 'status_aktif', required: false, type: Boolean })
  @ApiQuery({ name: 'search', required: false, type: String })
  findAll(
    @Query('role_id') role_id?: string,
    @Query('status_aktif') status_aktif?: string,
    @Query('search') search?: string,
  ) {
    return this.petugasService.findAll({ role_id, status_aktif, search });
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.petugasService.findOne(id);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Post()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['nik', 'nama_phl', 'jenis_kelamin', 'alamat', 'no_telp', 'email', 'role_id'],
      properties: {
        nik: { type: 'string' },
        nama_phl: { type: 'string' },
        jenis_kelamin: { type: 'string', enum: ['L', 'P'] },
        alamat: { type: 'string' },
        no_telp: { type: 'string' },
        email: { type: 'string', format: 'email' },
        role_id: { type: 'string', example: '1' },
        status_aktif: { type: 'boolean' },
      },
    },
  })
  create(@Body(new ZodValidationPipe(petugasFormSchema)) body: PetugasFormInput) {
    return this.petugasService.create(body);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Patch(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      properties: {
        nik: { type: 'string' },
        nama_phl: { type: 'string' },
        jenis_kelamin: { type: 'string', enum: ['L', 'P'] },
        alamat: { type: 'string' },
        no_telp: { type: 'string' },
        email: { type: 'string', format: 'email' },
        role_id: { type: 'string', example: '1' },
        status_aktif: { type: 'boolean' },
      },
    },
  })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(petugasFormSchema.partial())) body: Partial<PetugasFormInput>,
  ) {
    return this.petugasService.update(id, body);
  }

  @Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
  @Delete(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.petugasService.remove(id);
  }

  @Put(':id/signature')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['ttd_url'],
      properties: { ttd_url: { type: 'string', format: 'uri' } },
    },
  })
  updateSignature(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(
      new ZodValidationPipe(
        z.object({
          ttd_url: z.string().url('URL tanda tangan tidak valid'),
        }),
      ),
    )
    body: { ttd_url: string },
  ) {
    return this.petugasService.updateSignature(id, user, body.ttd_url);
  }
}
