import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AdminDashboardDto,
  CreateEventReportInput,
  ModerateEventInput,
  ResolveReportInput,
} from '@gather/shared';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  private async logAction(
    actorUserId: string,
    actorEmail: string,
    action: string,
    targetType: string,
    targetId: string,
    metadata: Record<string, unknown> = {},
  ) {
    await this.prisma.adminActivityLog.create({
      data: {
        actorUserId,
        actorEmail,
        action,
        targetType,
        targetId,
        metadata: metadata as Prisma.InputJsonValue,
      },
    });
  }

  async getDashboard(): Promise<AdminDashboardDto> {
    const [
      totalOrganizations,
      activeOrganizations,
      inactiveOrganizations,
      totalEvents,
      publishedEvents,
      draftEvents,
      cancelledEvents,
      totalRegistrations,
      openReports,
      recentActivity,
    ] = await Promise.all([
      this.prisma.organization.count(),
      this.prisma.organization.count({ where: { isActive: true } }),
      this.prisma.organization.count({ where: { isActive: false } }),
      this.prisma.event.count(),
      this.prisma.event.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.event.count({ where: { status: 'DRAFT' } }),
      this.prisma.event.count({ where: { status: 'CANCELLED' } }),
      this.prisma.registration.count(),
      this.prisma.eventReport.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      this.prisma.adminActivityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ]);

    return {
      totalOrganizations,
      activeOrganizations,
      inactiveOrganizations,
      totalEvents,
      publishedEvents,
      draftEvents,
      cancelledEvents,
      totalRegistrations,
      openReports,
      recentActivity: recentActivity.map((a) => ({
        id: a.id,
        actorEmail: a.actorEmail,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }

  async listOrganizations(search?: string, status?: string) {
    const where: Prisma.OrganizationWhereInput = {
      ...(status === 'active'
        ? { isActive: true }
        : status === 'inactive'
          ? { isActive: false }
          : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { slug: { contains: search, mode: 'insensitive' } },
              { contactEmail: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const items = await this.prisma.organization.findMany({
      where,
      include: {
        _count: { select: { events: true, members: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return {
      items: items.map((o) => ({
        id: o.id,
        name: o.name,
        slug: o.slug,
        contactEmail: o.contactEmail,
        isActive: o.isActive,
        eventCount: o._count.events,
        memberCount: o._count.members,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  async getOrganizationDetail(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        members: {
          include: { user: { select: { id: true, fullName: true, email: true } } },
        },
        events: {
          select: { id: true, title: true, slug: true, status: true, registeredCount: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return { organization: org };
  }

  async setOrganizationStatus(
    actorUserId: string,
    actorEmail: string,
    organizationId: string,
    isActive: boolean,
  ) {
    const existing = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!existing) throw new NotFoundException('Organization not found');

    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: { isActive },
    });

    await this.logAction(
      actorUserId,
      actorEmail,
      isActive ? 'ACTIVATE_ORGANIZATION' : 'DEACTIVATE_ORGANIZATION',
      'ORGANIZATION',
      organizationId,
      { name: updated.name },
    );

    return { organization: updated };
  }

  async listEvents(search?: string, status?: string) {
    const where: Prisma.EventWhereInput = {
      ...(status ? { status: status as 'DRAFT' | 'PUBLISHED' | 'CANCELLED' } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { slug: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const items = await this.prisma.event.findMany({
      where,
      include: {
        organization: { select: { id: true, name: true } },
        _count: { select: { reports: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return {
      items: items.map((e) => ({
        id: e.id,
        title: e.title,
        slug: e.slug,
        status: e.status,
        organizationName: e.organization.name,
        registeredCount: e.registeredCount,
        reportCount: e._count.reports,
        moderationReason: e.moderationReason,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  async moderateEvent(
    actorUserId: string,
    actorEmail: string,
    eventId: string,
    input: ModerateEventInput,
  ) {
    const existing = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) throw new NotFoundException('Event not found');

    const nextStatus = input.action === 'TAKE_DOWN' ? 'CANCELLED' : 'DRAFT';

    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        status: nextStatus,
        moderatedAt: new Date(),
        moderationReason: input.reason,
        ...(input.action === 'TAKE_DOWN'
          ? {
              cancelledAt: new Date(),
              cancellationReason: `Admin moderation: ${input.reason}`,
              registrationOpen: false,
            }
          : {}),
      },
    });

    await this.logAction(
      actorUserId,
      actorEmail,
      input.action === 'TAKE_DOWN' ? 'TAKE_DOWN_EVENT' : 'RESTORE_EVENT',
      'EVENT',
      eventId,
      { reason: input.reason, title: updated.title },
    );

    return { event: updated };
  }

  async submitPublicReport(slug: string, input: CreateEventReportInput) {
    const event = await this.prisma.event.findFirst({
      where: { slug, status: 'PUBLISHED' },
    });
    if (!event) throw new NotFoundException('Published event not found');

    const report = await this.prisma.eventReport.create({
      data: {
        eventId: event.id,
        reporterEmail: input.reporterEmail,
        reason: input.reason,
        details: input.details,
        status: 'OPEN',
      },
    });

    return { report: { id: report.id, status: report.status } };
  }

  async listReports(status?: string) {
    const items = await this.prisma.eventReport.findMany({
      where: status ? { status } : undefined,
      include: {
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            organization: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return {
      items: items.map((r) => ({
        id: r.id,
        eventId: r.eventId,
        eventTitle: r.event.title,
        eventSlug: r.event.slug,
        organizationName: r.event.organization.name,
        reporterEmail: r.reporterEmail,
        reason: r.reason,
        details: r.details,
        status: r.status,
        adminNotes: r.adminNotes,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
      })),
    };
  }

  async resolveReport(
    actorUserId: string,
    actorEmail: string,
    reportId: string,
    input: ResolveReportInput,
  ) {
    const existing = await this.prisma.eventReport.findUnique({ where: { id: reportId } });
    if (!existing) throw new NotFoundException('Report not found');

    const updated = await this.prisma.eventReport.update({
      where: { id: reportId },
      data: {
        status: input.status,
        adminNotes: input.adminNotes ?? existing.adminNotes,
        resolvedByUserId: actorUserId,
        resolvedAt: input.status === 'RESOLVED' || input.status === 'DISMISSED' ? new Date() : null,
      },
    });

    await this.logAction(actorUserId, actorEmail, 'UPDATE_REPORT', 'EVENT_REPORT', reportId, {
      status: input.status,
    });

    return { report: updated };
  }

  async listActivity() {
    const items = await this.prisma.adminActivityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return {
      items: items.map((a) => ({
        id: a.id,
        actorEmail: a.actorEmail,
        action: a.action,
        targetType: a.targetType,
        targetId: a.targetId,
        metadata: a.metadata,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }
}
