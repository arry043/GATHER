import { ForbiddenException, Injectable } from '@nestjs/common';
import type {
  OrganizationSubscriptionDto,
  OrganizationUsageSummary,
  PlanDto,
} from '@gather/shared';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  private serializePlan(plan: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    monthlyPriceCents: number;
    maxEvents: number;
    maxRegistrationsPerEvent: number;
    maxTeamMembers: number;
    maxStorageBytes: bigint;
    isDefault: boolean;
  }): PlanDto {
    return {
      id: plan.id,
      code: plan.code,
      name: plan.name,
      description: plan.description,
      monthlyPriceCents: plan.monthlyPriceCents,
      maxEvents: plan.maxEvents,
      maxRegistrationsPerEvent: plan.maxRegistrationsPerEvent,
      maxTeamMembers: plan.maxTeamMembers,
      maxStorageBytes: Number(plan.maxStorageBytes),
      isDefault: plan.isDefault,
    };
  }

  async ensureDefaultPlans(): Promise<{ freePlanId: string }> {
    const free = await this.prisma.plan.upsert({
      where: { code: 'FREE' },
      update: {},
      create: {
        code: 'FREE',
        name: 'Free Starter',
        description: 'Core event management, landing page builder, and free ticketing.',
        monthlyPriceCents: 0,
        maxEvents: 50,
        maxRegistrationsPerEvent: 5000,
        maxTeamMembers: 15,
        maxStorageBytes: BigInt(100 * 1024 * 1024),
        isDefault: true,
        isActive: true,
      },
      select: { id: true },
    });

    await this.prisma.plan.upsert({
      where: { code: 'PRO' },
      update: {},
      create: {
        code: 'PRO',
        name: 'Pro Growth',
        description: 'Expanded event capacity, team seats, and storage for growing organizations.',
        monthlyPriceCents: 4900,
        maxEvents: 500,
        maxRegistrationsPerEvent: 50000,
        maxTeamMembers: 100,
        maxStorageBytes: BigInt(2 * 1024 * 1024 * 1024),
        isDefault: false,
        isActive: true,
      },
    });

    return { freePlanId: free.id };
  }

  async ensureOrganizationSubscription(organizationId: string) {
    const existing = await this.prisma.organizationSubscription.findUnique({
      where: { organizationId },
      include: { plan: true },
    });
    if (existing) {
      return existing;
    }

    const { freePlanId } = await this.ensureDefaultPlans();
    const created = await this.prisma.organizationSubscription.create({
      data: {
        organizationId,
        planId: freePlanId,
        status: 'ACTIVE',
      },
      include: { plan: true },
    });

    await this.prisma.billingHistory.create({
      data: {
        organizationId,
        subscriptionId: created.id,
        planCode: created.plan.code,
        amountCents: 0,
        currency: 'USD',
        status: 'RECORDED',
        description: 'Initialized on Free Starter plan',
      },
    });

    return created;
  }

  async computeUsage(organizationId: string): Promise<OrganizationUsageSummary> {
    const [eventsCount, teamMembersCount, totalRegistrationsCount, mediaAgg, uploadAgg] =
      await Promise.all([
        this.prisma.event.count({
          where: { organizationId, status: { not: 'ARCHIVED' } },
        }),
        this.prisma.organizationMember.count({
          where: { organizationId },
        }),
        this.prisma.registration.count({
          where: { organizationId, status: 'CONFIRMED' },
        }),
        this.prisma.eventMedia.aggregate({
          where: { event: { organizationId } },
          _sum: { sizeBytes: true },
        }),
        this.prisma.uploadedRegistrationFile.aggregate({
          where: { organizationId },
          _sum: { sizeBytes: true },
        }),
      ]);

    const storageBytes = (mediaAgg._sum.sizeBytes ?? 0) + (uploadAgg._sum.sizeBytes ?? 0);

    await Promise.all([
      this.prisma.usageRecord.upsert({
        where: { organizationId_metric: { organizationId, metric: 'EVENTS_COUNT' } },
        update: { value: BigInt(eventsCount) },
        create: { organizationId, metric: 'EVENTS_COUNT', value: BigInt(eventsCount) },
      }),
      this.prisma.usageRecord.upsert({
        where: { organizationId_metric: { organizationId, metric: 'TEAM_MEMBERS_COUNT' } },
        update: { value: BigInt(teamMembersCount) },
        create: { organizationId, metric: 'TEAM_MEMBERS_COUNT', value: BigInt(teamMembersCount) },
      }),
      this.prisma.usageRecord.upsert({
        where: { organizationId_metric: { organizationId, metric: 'STORAGE_BYTES' } },
        update: { value: BigInt(storageBytes) },
        create: { organizationId, metric: 'STORAGE_BYTES', value: BigInt(storageBytes) },
      }),
    ]);

    return {
      eventsCount,
      teamMembersCount,
      storageBytes,
      totalRegistrationsCount,
    };
  }

  async getOrganizationSubscription(organizationId: string): Promise<OrganizationSubscriptionDto> {
    const sub = await this.ensureOrganizationSubscription(organizationId);
    const [usage, billingHistory] = await Promise.all([
      this.computeUsage(organizationId),
      this.prisma.billingHistory.findMany({
        where: { organizationId },
        orderBy: { recordedAt: 'desc' },
        take: 20,
      }),
    ]);

    return {
      id: sub.id,
      organizationId: sub.organizationId,
      status: sub.status,
      trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
      currentPeriodStart: sub.currentPeriodStart.toISOString(),
      currentPeriodEnd: sub.currentPeriodEnd?.toISOString() ?? null,
      plan: this.serializePlan(sub.plan),
      usage,
      billingHistory: billingHistory.map((b) => ({
        id: b.id,
        planCode: b.planCode,
        amountCents: b.amountCents,
        currency: b.currency,
        status: b.status,
        description: b.description,
        recordedAt: b.recordedAt.toISOString(),
      })),
    };
  }

  async listPlans(): Promise<PlanDto[]> {
    await this.ensureDefaultPlans();
    const plans = await this.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { monthlyPriceCents: 'asc' },
    });
    return plans.map((p) => this.serializePlan(p));
  }

  async assertCanCreateEvent(organizationId: string): Promise<void> {
    const sub = await this.ensureOrganizationSubscription(organizationId);
    const currentEvents = await this.prisma.event.count({
      where: { organizationId, status: { not: 'ARCHIVED' } },
    });
    if (currentEvents >= sub.plan.maxEvents) {
      throw new ForbiddenException(
        `Your ${sub.plan.name} plan allows up to ${sub.plan.maxEvents} active events.`,
      );
    }
  }

  async assertCanInviteMember(organizationId: string): Promise<void> {
    const sub = await this.ensureOrganizationSubscription(organizationId);
    const [membersCount, pendingInvitesCount] = await Promise.all([
      this.prisma.organizationMember.count({ where: { organizationId } }),
      this.prisma.teamInvitation.count({ where: { organizationId, status: 'PENDING' } }),
    ]);
    if (membersCount + pendingInvitesCount >= sub.plan.maxTeamMembers) {
      throw new ForbiddenException(
        `Your ${sub.plan.name} plan allows up to ${sub.plan.maxTeamMembers} team members.`,
      );
    }
  }

  async assertCanRegisterForEvent(
    organizationId: string,
    eventId: string,
    requestedQuantity: number,
  ): Promise<void> {
    const sub = await this.ensureOrganizationSubscription(organizationId);
    const agg = await this.prisma.registration.aggregate({
      where: { eventId, status: 'CONFIRMED' },
      _sum: { quantity: true },
    });
    const currentCount = agg._sum.quantity ?? 0;
    if (currentCount + requestedQuantity > sub.plan.maxRegistrationsPerEvent) {
      throw new ForbiddenException(
        `This event has reached the registration limit (${sub.plan.maxRegistrationsPerEvent}) for its organization plan.`,
      );
    }
  }

  async assertCanUseStorage(organizationId: string, incomingBytes: number): Promise<void> {
    const sub = await this.ensureOrganizationSubscription(organizationId);
    const usage = await this.computeUsage(organizationId);
    if (usage.storageBytes + incomingBytes > Number(sub.plan.maxStorageBytes)) {
      throw new ForbiddenException(
        `Storage limit exceeded for your ${sub.plan.name} plan.`,
      );
    }
  }
}
