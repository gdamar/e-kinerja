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
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  adminResetPasswordSchema,
  createAkunSchema,
  updateAkunSchema,
} from '../akun/akun.schemas';
import type {
  AdminResetPasswordInput,
  CreateAkunInput,
  UpdateAkunInput,
} from '../akun/akun.schemas';
import { AkunService } from '../services/akun.service';

@ApiTags('Admin Akun')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleCode.OPERATOR, RoleCode.KEPALA_SESI)
@Controller('akun')
export class AkunController {
  constructor(private readonly akunService: AkunService) {}

  @Get()
  findAll() {
    return this.akunService.findAll();
  }

  @Post()
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['petugas_id', 'email', 'password'],
      properties: {
        petugas_id: { type: 'string', format: 'uuid' },
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 6 },
        is_active: { type: 'boolean', default: true },
      },
    },
  })
  create(@Body(new ZodValidationPipe(createAkunSchema)) body: CreateAkunInput) {
    return this.akunService.create(body);
  }

  @Patch(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        is_active: { type: 'boolean' },
        role_id: { type: 'integer', minimum: 1 },
      },
    },
  })
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(updateAkunSchema)) body: UpdateAkunInput,
  ) {
    return this.akunService.update(id, body);
  }

  @Post(':id/password-reset')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiBody({
    required: true,
    schema: {
      type: 'object',
      required: ['new_password'],
      properties: { new_password: { type: 'string', minLength: 6 } },
    },
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(adminResetPasswordSchema)) body: AdminResetPasswordInput,
  ) {
    await this.akunService.resetPassword(id, body);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.akunService.remove(id);
  }
}
