import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ORG_ROLES, type OrgRole } from '@gather/shared';
import { ORG_ROLES_KEY } from './auth.decorator';
import type { AuthenticatedRequest } from './auth.types';

const ALLOWED_ORG_ROLES = new Set<string>(ORG_ROLES);

@Injectable()
export class OrgMemberGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.auth?.activeOrganizationId || !req.auth.activeRole) {
      throw new ForbiddenException('Active organization membership is required');
    }
    if (!ALLOWED_ORG_ROLES.has(req.auth.activeRole)) {
      throw new ForbiddenException('Organization membership is required');
    }
    return true;
  }
}

@Injectable()
export class OrgOwnerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.auth?.activeOrganizationId || req.auth.activeRole !== 'ORGANIZATION_OWNER') {
      throw new ForbiddenException('Organization owner permissions are required');
    }
    return true;
  }
}

@Injectable()
export class OrgRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<OrgRole[] | undefined>(ORG_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.auth?.activeOrganizationId || !req.auth.activeRole) {
      throw new ForbiddenException('Active organization membership is required');
    }
    if (!requiredRoles.includes(req.auth.activeRole as OrgRole)) {
      throw new ForbiddenException('Insufficient organization role permissions');
    }
    return true;
  }
}

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.auth?.user.isPlatformAdmin) {
      throw new ForbiddenException('Platform administrator permissions are required');
    }
    return true;
  }
}
