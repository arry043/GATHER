import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  AuthUser,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyEmailInput,
} from '@gather/shared';
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  slugify,
  verifyPassword,
} from '../../common/crypto/crypto.util';
import type { ApiEnv } from '../../config/env.validation';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';

export interface SessionCookiesResult {
  user: AuthUser;
  sessionToken: string;
  csrfToken: string;
  expiresAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<ApiEnv, true>,
    private readonly emailService: EmailService,
  ) {}

  private getSessionExpiresAt(): Date {
    const ttlHours = this.configService.get('SESSION_TTL_HOURS', { infer: true });
    return new Date(Date.now() + ttlHours * 60 * 60 * 1000);
  }

  private async buildUniqueOrgSlug(baseName: string, requestedSlug?: string): Promise<string> {
    if (requestedSlug) {
      const existing = await this.prisma.organization.findUnique({
        where: { slug: requestedSlug },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException('Organization slug is already in use');
      }
      return requestedSlug;
    }

    const base = slugify(baseName) || 'organization';
    const existing = await this.prisma.organization.findUnique({
      where: { slug: base },
      select: { id: true },
    });
    if (!existing) {
      return base;
    }
    return `${base}-${generateOpaqueToken(3)}`;
  }

  private async loadAuthUser(
    userId: string,
    activeOrganizationId: string | null,
  ): Promise<AuthUser> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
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
    });

    const activeMemberships = user.memberships.filter((m) => m.organization.isActive);
    const resolvedMembership =
      activeMemberships.find((m) => m.organizationId === activeOrganizationId) ??
      activeMemberships[0] ??
      null;

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      emailVerified: user.emailVerified,
      isPlatformAdmin: user.isPlatformAdmin,
      activeOrganizationId: resolvedMembership?.organizationId ?? null,
      memberships: activeMemberships.map((m) => ({
        organizationId: m.organization.id,
        organizationName: m.organization.name,
        organizationSlug: m.organization.slug,
        organizationLogoUrl: m.organization.logoUrl,
        role: m.role,
      })),
    };
  }

  async register(
    input: RegisterInput,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<SessionCookiesResult> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const orgSlug = await this.buildUniqueOrgSlug(input.organizationName, input.organizationSlug);
    const passwordHash = await hashPassword(input.password);
    const sessionToken = generateOpaqueToken(32);
    const csrfToken = generateOpaqueToken(24);
    const verificationToken = generateOpaqueToken(32);
    const sessionExpiresAt = this.getSessionExpiresAt();
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          fullName: input.fullName,
          passwordHash,
        },
      });

      const organization = await tx.organization.create({
        data: {
          name: input.organizationName,
          slug: orgSlug,
          contactEmail: input.email,
          contactPhone: input.phone?.trim() || null,
        },
      });

      await tx.organizationMember.create({
        data: {
          organizationId: organization.id,
          userId: user.id,
          role: 'ORGANIZATION_OWNER',
        },
      });

      await tx.verificationToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(verificationToken),
          expiresAt: verificationExpiresAt,
        },
      });

      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(sessionToken),
          activeOrganizationId: organization.id,
          expiresAt: sessionExpiresAt,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });

      return { userId: user.id, organizationId: organization.id };
    });

    const appUrl = this.configService.get('APP_URL', { infer: true });
    const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(verificationToken)}`;
    await this.emailService.sendVerificationEmail(input.email, input.fullName, verifyUrl);

    const authUser = await this.loadAuthUser(created.userId, created.organizationId);
    return {
      user: authUser,
      sessionToken,
      csrfToken,
      expiresAt: sessionExpiresAt,
    };
  }

  async login(
    input: LoginInput,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<SessionCookiesResult> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        memberships: {
          include: { organization: { select: { id: true, isActive: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const firstActiveOrg =
      user.memberships.find((m) => m.organization.isActive)?.organization.id ?? null;
    const sessionToken = generateOpaqueToken(32);
    const csrfToken = generateOpaqueToken(24);
    const expiresAt = this.getSessionExpiresAt();

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(sessionToken),
        activeOrganizationId: firstActiveOrg,
        expiresAt,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    });

    const authUser = await this.loadAuthUser(user.id, firstActiveOrg);
    return {
      user: authUser,
      sessionToken,
      csrfToken,
      expiresAt,
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async verifyEmail(input: VerifyEmailInput): Promise<{ verified: boolean }> {
    const tokenHash = hashToken(input.token);
    const record = await this.prisma.verificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
      throw new BadRequestException('Verification token is invalid or has expired');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.user.update({
        where: { id: record.userId },
        data: {
          emailVerified: true,
          emailVerifiedAt: record.user.emailVerifiedAt ?? new Date(),
        },
      });
    });

    return { verified: true };
  }

  async resendVerification(userId: string): Promise<{ sent: boolean }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email address is already verified');
    }

    const verificationToken = generateOpaqueToken(32);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.verificationToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.verificationToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(verificationToken),
          expiresAt,
        },
      });
    });

    const appUrl = this.configService.get('APP_URL', { infer: true });
    const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(verificationToken)}`;
    await this.emailService.sendVerificationEmail(user.email, user.fullName, verifyUrl);

    return { sent: true };
  }

  async forgotPassword(input: ForgotPasswordInput): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
    });

    if (user) {
      const resetToken = generateOpaqueToken(32);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await this.prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        });
        await tx.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: hashToken(resetToken),
            expiresAt,
          },
        });
      });

      const appUrl = this.configService.get('APP_URL', { infer: true });
      const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
      await this.emailService.sendPasswordResetEmail(user.email, user.fullName, resetUrl);
    }

    return {
      message: 'If an account with that email exists, a password reset link has been sent.',
    };
  }

  async resetPassword(input: ResetPasswordInput): Promise<{ reset: boolean }> {
    const tokenHash = hashToken(input.token);
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= new Date()) {
      throw new BadRequestException('Password reset token is invalid or has expired');
    }

    const passwordHash = await hashPassword(input.password);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      });
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });
      await tx.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });

    return { reset: true };
  }

  async switchOrganization(
    sessionId: string,
    userId: string,
    organizationId: string,
  ): Promise<AuthUser> {
    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId,
        },
      },
      include: {
        organization: { select: { isActive: true } },
      },
    });

    if (!membership || !membership.organization.isActive) {
      throw new ForbiddenException('You do not have access to the requested organization');
    }

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { activeOrganizationId: organizationId },
    });

    return this.loadAuthUser(userId, organizationId);
  }

  async changePassword(
    userId: string,
    currentSessionId: string,
    input: ChangePasswordInput,
  ): Promise<{ changed: true }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });
    if (!user) {
      throw new UnauthorizedException('User account not found');
    }
    const valid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const newHash = await hashPassword(input.newPassword);
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash },
      });
      await tx.session.updateMany({
        where: {
          userId,
          id: { not: currentSessionId },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    });

    return { changed: true };
  }
}
