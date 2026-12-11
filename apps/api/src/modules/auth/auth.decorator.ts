import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { OrgRole } from '@gather/shared';
import type { AuthenticatedRequest, AuthContext } from './auth.types';

export const ORG_ROLES_KEY = 'gather:org_roles';

export const OrgRoles = (...roles: OrgRole[]) => SetMetadata(ORG_ROLES_KEY, roles);

export const CurrentAuth = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthContext => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return req.auth;
  },
);
