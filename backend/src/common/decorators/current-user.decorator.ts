import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RoleCode } from '../constants/roles';

export interface AuthenticatedUser {
  akunId: string;
  petugasId: string;
  email: string;
  roleId: number;
  roleName: string;
  roleCode: RoleCode;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
