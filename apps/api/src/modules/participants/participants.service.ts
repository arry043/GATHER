import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  AnalyticsQuery,
  AnalyticsSummaryDto,
  ListParticipantsQuery,
  ParticipantDetailDto,
  ParticipantListItemDto,
} from '@gather/shared';
import { PrismaService } from '../../database/prisma.service';

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection (=, +, -, @, \t, \r)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

@Injectable()
export class ParticipantsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(
    organizationId: string,
    query: ListParticipantsQuery,
  ): Prisma.RegistrationWhereInput {
    return {
      organizationId,
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.ticketCategoryId ? { ticketCategoryId: query.ticketCategoryId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.checkedIn === 'true'
        ? { checkedInAt: { not: null } }
        : query.checkedIn === 'false'
          ? { checkedInAt: null }
          : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            submittedAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { participantName: { contains: query.search, mode: 'insensitive' } },
              { participantEmail: { contains: query.search, mode: 'insensitive' } },
              { participantPhone: { contains: query.search, mode: 'insensitive' } },
              { referenceCode: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
  }

  async listParticipants(organizationId: string, query: ListParticipantsQuery) {
    const where = this.buildWhere(organizationId, query);
    const orderBy: Prisma.RegistrationOrderByWithRelationInput = {
      [query.sortBy]: query.sortOrder,
    };

    const [total, rows] = await Promise.all([
      this.prisma.registration.count({ where }),
      this.prisma.registration.findMany({
        where,
        include: {
          event: { select: { title: true } },
          ticketCategory: { select: { name: true } },
        },
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    const items: ParticipantListItemDto[] = rows.map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      eventId: r.eventId,
      eventTitle: r.event.title,
      ticketCategoryId: r.ticketCategoryId,
      ticketName: r.ticketCategory.name,
      quantity: r.quantity,
      participantName: r.participantName,
      participantEmail: r.participantEmail,
      participantPhone: r.participantPhone,
      status: r.status,
      checkedIn: r.checkedInAt !== null,
      checkedInAt: r.checkedInAt?.toISOString() ?? null,
      submittedAt: r.submittedAt.toISOString(),
    }));

    return {
      items,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getParticipantDetail(
    organizationId: string,
    registrationId: string,
  ): Promise<ParticipantDetailDto> {
    const row = await this.prisma.registration.findFirst({
      where: { id: registrationId, organizationId },
      include: {
        event: { select: { title: true } },
        ticketCategory: { select: { name: true } },
        responses: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!row) {
      throw new NotFoundException('Participant registration not found');
    }

    return {
      id: row.id,
      referenceCode: row.referenceCode,
      eventId: row.eventId,
      eventTitle: row.event.title,
      ticketCategoryId: row.ticketCategoryId,
      ticketName: row.ticketCategory.name,
      quantity: row.quantity,
      participantName: row.participantName,
      participantEmail: row.participantEmail,
      participantPhone: row.participantPhone,
      status: row.status,
      checkedIn: row.checkedInAt !== null,
      checkedInAt: row.checkedInAt?.toISOString() ?? null,
      submittedAt: row.submittedAt.toISOString(),
      responses: row.responses.map((resp) => ({
        id: resp.id,
        fieldId: resp.fieldId,
        fieldLabel: resp.fieldLabel,
        fieldType: resp.fieldType,
        value: resp.valueJson,
      })),
      ticketReference: row.referenceCode,
      checkInHistory: row.checkedInAt
        ? [
            {
              id: row.id,
              action: 'CHECKED_IN',
              staffName: null,
              createdAt: row.checkedInAt.toISOString(),
            },
          ]
        : [],
    };
  }

  async exportParticipantsCsv(
    organizationId: string,
    query: ListParticipantsQuery,
  ): Promise<string> {
    const where = this.buildWhere(organizationId, query);
    const headers = [
      'Registration ID',
      'Participant Name',
      'Email',
      'Phone',
      'Event',
      'Ticket Category',
      'Quantity',
      'Status',
      'Checked In',
      'Registration Date',
    ];

    const lines: string[] = [headers.map(escapeCsvCell).join(',')];

    // Keyset/chunked pagination for large dataset safety
    const batchSize = 500;
    let skip = 0;
    while (true) {
      const batch = await this.prisma.registration.findMany({
        where,
        include: {
          event: { select: { title: true } },
          ticketCategory: { select: { name: true } },
        },
        orderBy: [{ submittedAt: 'desc' }, { id: 'asc' }],
        skip,
        take: batchSize,
      });

      if (batch.length === 0) break;

      for (const r of batch) {
        lines.push(
          [
            r.referenceCode,
            r.participantName ?? '',
            r.participantEmail ?? '',
            r.participantPhone ?? '',
            r.event.title,
            r.ticketCategory.name,
            r.quantity,
            r.status,
            r.checkedInAt ? 'Yes' : 'No',
            r.submittedAt.toISOString(),
          ]
            .map(escapeCsvCell)
            .join(','),
        );
      }

      if (batch.length < batchSize) break;
      skip += batchSize;
    }

    return `\uFEFF${lines.join('\n')}`;
  }

  async getAnalytics(organizationId: string, query: AnalyticsQuery): Promise<AnalyticsSummaryDto> {
    const baseWhere: Prisma.RegistrationWhereInput = {
      organizationId,
      ...(query.eventId ? { eventId: query.eventId } : {}),
      ...(query.dateFrom || query.dateTo
        ? {
            submittedAt: {
              ...(query.dateFrom ? { gte: new Date(query.dateFrom) } : {}),
              ...(query.dateTo ? { lte: new Date(query.dateTo) } : {}),
            },
          }
        : {}),
    };

    const [
      totalRegistrations,
      confirmedRegistrations,
      cancelledRegistrations,
      checkedInCount,
      ticketAgg,
      events,
      tickets,
    ] = await Promise.all([
      this.prisma.registration.count({ where: baseWhere }),
      this.prisma.registration.count({ where: { ...baseWhere, status: 'CONFIRMED' } }),
      this.prisma.registration.count({ where: { ...baseWhere, status: 'CANCELLED' } }),
      this.prisma.registration.count({
        where: { ...baseWhere, status: 'CONFIRMED', checkedInAt: { not: null } },
      }),
      this.prisma.registration.aggregate({
        where: { ...baseWhere, status: 'CONFIRMED' },
        _sum: { quantity: true },
      }),
      this.prisma.event.findMany({
        where: {
          organizationId,
          ...(query.eventId ? { id: query.eventId } : {}),
        },
        select: { id: true, maxCapacity: true, registeredCount: true },
      }),
      this.prisma.ticketCategory.findMany({
        where: {
          organizationId,
          ...(query.eventId ? { eventId: query.eventId } : {}),
        },
        include: { event: { select: { title: true } } },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    const totalTicketsAllocated = ticketAgg._sum.quantity ?? 0;

    let totalCapacity: number | null = null;
    if (events.length > 0 && events.every((e) => e.maxCapacity !== null)) {
      totalCapacity = events.reduce((acc, e) => acc + (e.maxCapacity ?? 0), 0);
    } else if (tickets.length > 0) {
      totalCapacity = tickets.reduce((acc, t) => acc + t.quantityTotal, 0);
    }

    const totalOccupied = events.reduce((acc, e) => acc + e.registeredCount, 0);
    const remainingCapacity =
      totalCapacity !== null ? Math.max(0, totalCapacity - totalOccupied) : null;

    const attendanceRatePercent =
      confirmedRegistrations > 0 ? Math.round((checkedInCount / confirmedRegistrations) * 100) : 0;

    // Aggregate time-series using PostgreSQL date_trunc
    const truncUnit =
      query.granularity === 'month' ? 'month' : query.granularity === 'week' ? 'week' : 'day';
    const eventFilterSql = query.eventId
      ? Prisma.sql`AND "event_id" = ${query.eventId}::uuid`
      : Prisma.empty;
    const fromFilterSql = query.dateFrom
      ? Prisma.sql`AND "submitted_at" >= ${new Date(query.dateFrom)}`
      : Prisma.empty;
    const toFilterSql = query.dateTo
      ? Prisma.sql`AND "submitted_at" <= ${new Date(query.dateTo)}`
      : Prisma.empty;

    const trendRows = await this.prisma.$queryRaw<
      Array<{ bucket: Date; registrations: bigint; tickets: bigint }>
    >`
      SELECT
        date_trunc(${truncUnit}, "submitted_at") AS bucket,
        COUNT(*)::bigint AS registrations,
        COALESCE(SUM("quantity"), 0)::bigint AS tickets
      FROM "registrations"
      WHERE "organization_id" = ${organizationId}::uuid
        ${eventFilterSql}
        ${fromFilterSql}
        ${toFilterSql}
      GROUP BY bucket
      ORDER BY bucket ASC
    `;

    return {
      totalRegistrations,
      confirmedRegistrations,
      cancelledRegistrations,
      totalTicketsAllocated,
      totalCapacity,
      remainingCapacity,
      checkedInCount,
      attendanceRatePercent,
      ticketDistribution: tickets.map((t) => ({
        ticketCategoryId: t.id,
        ticketName: t.name,
        eventTitle: t.event.title,
        quantityTotal: t.quantityTotal,
        quantityRegistered: t.quantityRegistered,
        quantityRemaining: Math.max(0, t.quantityTotal - t.quantityRegistered),
        isSoldOut: t.quantityRegistered >= t.quantityTotal,
      })),
      registrationsOverTime: trendRows.map((row) => ({
        bucket: row.bucket.toISOString().slice(0, 10),
        registrations: Number(row.registrations),
        tickets: Number(row.tickets),
      })),
    };
  }
}
