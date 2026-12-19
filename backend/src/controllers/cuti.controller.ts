import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleCode } from '../common/constants/roles';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createCutiSchema,
  cutiDecisionSchema,
  CutiService,
} from '../services/cuti.service';
import type { CreateCutiInput, CutiDecisionInput } from '../services/cuti.service';

@ApiTags('Cuti')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('cuti')
export class CutiController {
  constructor(private readonly cutiService: CutiService) {}

  @Roles(RoleCode.PETUGAS)
  @Get('quota')
  @ApiQuery({ name: 'year', required: false, type: Number, minimum: 2000 })
  getQuota(@CurrentUser() user: AuthenticatedUser, @Query('year') year?: string) {
    return this.cutiService.getQuota(user.petugasId, year ? Number(year) : undefined);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.cutiService.findAll(user);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.cutiService.findOne(id, user);
  }

  @Roles(RoleCode.PETUGAS)
  @Post()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['jenis_cuti', 'tgl_mulai', 'tgl_selesai', 'alasan'],
      properties: {
        jenis_cuti: { type: 'string', enum: ['Tahunan', 'Sakit', 'Alasan Penting'] },
        tgl_mulai: { type: 'string', format: 'date' },
        tgl_selesai: { type: 'string', format: 'date' },
        alasan: { type: 'string', minLength: 1 },
        lampiran_url: { type: 'string', nullable: true, format: 'uri' },
      },
    },
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCutiSchema)) body: CreateCutiInput,
  ) {
    return this.cutiService.create(user, body);
  }

  @Roles(RoleCode.OPERATOR)
  @Patch(':id/decision')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['status_approval'],
      properties: {
        status_approval: { type: 'string', enum: ['Disetujui', 'Ditangguhkan', 'Tidak Disetujui'] },
        catatan_operator: { type: 'string', nullable: true },
      },
    },
  })
  decide(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(cutiDecisionSchema)) body: CutiDecisionInput,
  ) {
    return this.cutiService.decide(id, user, body);
  }
}
