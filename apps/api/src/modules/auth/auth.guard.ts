import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { hashToken } from '../../common/crypto/crypto.util';
import { PrismaService } from '../../database/prisma.service';
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  SESSION_COOKIE_NAME,
  type AuthenticatedRequest,
} from './auth.types';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const rawSessionToken = cookies[SESSION_COOKIE_NAME];

    if (!rawSessionToken) {
      throw new UnauthorizedException('Authentication required');
    }

    if (STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      const csrfCookie = cookies[CSRF_COOKIE_NAME];
      const csrfHeader = req.header(CSRF_HEADER_NAME);
      if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
        throw new ForbiddenException('Invalid or missing CSRF token');
      }
    }

    const tokenHash = hashToken(rawSessionToken);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            memberships: {
              include: {
                organization: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    logoUrl: true,
                    isActive: true,
                  },
                },
              },
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt !== null || session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Session expired or invalid');
    }

    const activeMemberships = session.user.memberships.filter((m) => m.organization.isActive);
    const resolvedMembership =
      activeMemberships.find((m) => m.organizationId === session.activeOrganizationId) ??
      activeMemberships[0] ??
      null;

    const authReq = req as AuthenticatedRequest;
    authReq.auth = {
      sessionId: session.id,
      activeOrganizationId: resolvedMembership?.organizationId ?? null,
      activeRole:
        resolvedMembership?.role ?? (session.user.isPlatformAdmin ? 'PLATFORM_ADMIN' : null),
      user: {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        emailVerified: session.user.emailVerified,
        isPlatformAdmin: session.user.isPlatformAdmin,
        activeOrganizationId: resolvedMembership?.organizationId ?? null,
        memberships: activeMemberships.map((m) => ({
          organizationId: m.organization.id,
          organizationName: m.organization.name,
          organizationSlug: m.organization.slug,
          organizationLogoUrl: m.organization.logoUrl,
          role: m.role,
        })),
      },
    };

    return true;
  }
}
