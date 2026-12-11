import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  InviteMemberInput,
  OrganizationMemberItem,
  OrganizationProfile,
  UpdateMemberRoleInput,
  UpdateOrganizationInput,
} from '@gather/shared';
import { generateOpaqueToken, hashToken } from '../../common/crypto/crypto.util';
import type { ApiEnv } from '../../config/env.validation';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { StorageService } from '../storage/storage.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<ApiEnv, true>,
    private readonly storageService: StorageService,
    private readonly emailService: EmailService,
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  private serializeOrg(org: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    description: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    websiteUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): OrganizationProfile {
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      logoUrl: org.logoUrl,
      description: org.description,
      contactEmail: org.contactEmail,
      contactPhone: org.contactPhone,
      websiteUrl: org.websiteUrl,
      createdAt: org.createdAt.toISOString(),
      updatedAt: org.updatedAt.toISOString(),
    };
  }

  async getMyOrganization(organizationId: string): Promise<OrganizationProfile> {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) {
      throw new NotFoundException('Organization not found');
    }
    return this.serializeOrg(org);
  }

  async updateMyOrganization(
    organizationId: string,
    input: UpdateOrganizationInput,
  ): Promise<OrganizationProfile> {
    if (input.slug) {
      const conflict = await this.prisma.organization.findFirst({
        where: {
          slug: input.slug,
          id: { not: organizationId },
        },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictException('Organization slug is already in use');
      }
    }

    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail || null } : {}),
        ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone || null } : {}),
        ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl || null } : {}),
      },
    });

    return this.serializeOrg(updated);
  }

  async updateOrganizationLogo(
    organizationId: string,
    file: Express.Multer.File | undefined,
  ): Promise<OrganizationProfile> {
    const uploaded = await this.storageService.uploadImage(file, 'organizations');
    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: { logoUrl: uploaded.url },
    });
    return this.serializeOrg(updated);
  }

  async listMembers(organizationId: string): Promise<OrganizationMemberItem[]> {
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return members.map((m) => ({
      id: m.id,
      userId: m.user.id,
      fullName: m.user.fullName,
      email: m.user.email,
      role: m.role,
      joinedAt: m.createdAt.toISOString(),
    }));
  }

  async inviteMember(
    organizationId: string,
    actorUserId: string,
    actorName: string,
    input: InviteMemberInput,
  ) {
    await this.subscriptionsService.assertCanInviteMember(organizationId);
    const org = await this.prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
    });

    const existingMember = await this.prisma.organizationMember.findFirst({
      where: { organizationId, user: { email: input.email } },
    });
    if (existingMember) {
      throw new ConflictException('User is already a member of this organization');
    }

    const token = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await this.prisma.teamInvitation.create({
      data: {
        organizationId,
        email: input.email,
        role: input.role,
        tokenHash: hashToken(token),
        status: 'PENDING',
        invitedByUserId: actorUserId,
        expiresAt,
      },
    });

    await this.prisma.activityLog.create({
      data: {
        organizationId,
        actorUserId,
        actorName,
        action: 'INVITE_MEMBER',
        targetType: 'TEAM_INVITATION',
        targetId: invitation.id,
        metadata: { email: input.email, role: input.role },
      },
    });

    const appUrl = this.configService.get('APP_URL', { infer: true });
    const inviteUrl = `${appUrl}/dashboard/team?invite=${encodeURIComponent(token)}`;
    await this.emailService.sendEmail({
      to: input.email,
      subject: `Invitation to join ${org.name} on GATHER`,
      template: 'REGISTRATION_CONFIRMATION',
      text: `You have been invited to join ${org.name} as ${input.role}. Accept: ${inviteUrl}`,
      html: `<p>You have been invited to join <strong>${org.name}</strong>.</p><p><a href="${inviteUrl}">Accept invitation</a></p>`,
      metadata: { inviteUrl },
    });

    return {
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt.toISOString(),
      },
    };
  }

  async listInvitations(organizationId: string) {
    const items = await this.prisma.teamInvitation.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
    return {
      items: items.map((i) => ({
        id: i.id,
        email: i.email,
        role: i.role,
        status: i.status,
        expiresAt: i.expiresAt.toISOString(),
      })),
    };
  }

  async revokeInvitation(organizationId: string, invitationId: string) {
    const inv = await this.prisma.teamInvitation.findFirst({
      where: { id: invitationId, organizationId },
    });
    if (!inv) throw new NotFoundException('Invitation not found');
    const updated = await this.prisma.teamInvitation.update({
      where: { id: inv.id },
      data: { status: 'REVOKED' },
    });
    return { invitation: updated };
  }

  async acceptInvitation(userId: string, userEmail: string, token: string) {
    const inv = await this.prisma.teamInvitation.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (!inv || inv.status !== 'PENDING' || inv.expiresAt <= new Date()) {
      throw new BadRequestException('Invitation token is invalid or has expired');
    }
    if (inv.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new ForbiddenException('This invitation was issued for a different email address');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.organizationMember.upsert({
        where: {
          organizationId_userId: {
            organizationId: inv.organizationId,
            userId,
          },
        },
        update: { role: inv.role },
        create: {
          organizationId: inv.organizationId,
          userId,
          role: inv.role,
        },
      });
      await tx.teamInvitation.update({
        where: { id: inv.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      });
    });

    return { accepted: true, organizationId: inv.organizationId };
  }

  async updateMemberRole(organizationId: string, memberId: string, input: UpdateMemberRoleInput) {
    const member = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId },
    });
    if (!member) throw new NotFoundException('Member not found');

    if (member.role === 'ORGANIZATION_OWNER' && input.role !== 'ORGANIZATION_OWNER') {
      const ownerCount = await this.prisma.organizationMember.count({
        where: { organizationId, role: 'ORGANIZATION_OWNER' },
      });
      if (ownerCount <= 1) {
        throw new BadRequestException('Organization must retain at least one owner');
      }
    }

    const updated = await this.prisma.organizationMember.update({
      where: { id: member.id },
      data: { role: input.role },
    });
    return { member: updated };
  }

  async removeMember(organizationId: string, memberId: string) {
    const member = await this.prisma.organizationMember.findFirst({
      where: { id: memberId, organizationId },
    });
    if (!member) throw new NotFoundException('Member not found');

    if (member.role === 'ORGANIZATION_OWNER') {
      const ownerCount = await this.prisma.organizationMember.count({
        where: { organizationId, role: 'ORGANIZATION_OWNER' },
      });
      if (ownerCount <= 1) {
        throw new BadRequestException('Cannot remove the last organization owner');
      }
    }

    await this.prisma.organizationMember.delete({ where: { id: member.id } });
    return { removed: true };
  }

  async listNotifications(organizationId: string) {
    const items = await this.prisma.notification.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return { items };
  }

  async listActivityLogs(organizationId: string) {
    const items = await this.prisma.activityLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { items };
  }
}
