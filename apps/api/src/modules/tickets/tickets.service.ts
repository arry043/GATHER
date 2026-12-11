import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { TicketCategory } from '@prisma/client';
import type {
  CreateTicketInput,
  EventCapacitySummaryDto,
  EventRegistrationAvailability,
  TicketAvailabilityState,
  TicketCategoryDto,
  UpdateTicketInput,
} from '@gather/shared';
import { PrismaService } from '../../database/prisma.service';
import { EventsService } from '../events/events.service';

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  computeTicketAvailability(
    ticket: TicketCategory,
    eventOpen: boolean,
    now: Date,
  ): TicketAvailabilityState {
    if (!ticket.isActive || !eventOpen) {
      return 'CLOSED';
    }
    if (ticket.registrationStartAt && now < ticket.registrationStartAt) {
      return 'UPCOMING';
    }
    if (ticket.registrationEndAt && now > ticket.registrationEndAt) {
      return 'CLOSED';
    }
    if (ticket.quantityRegistered >= ticket.quantityTotal) {
      return 'SOLD_OUT';
    }
    return 'OPEN';
  }

  computeEventCapacitySummary(
    event: {
      status: string;
      endAt: Date;
      registrationOpen: boolean;
      registrationStartAt: Date | null;
      registrationEndAt: Date | null;
      maxCapacity: number | null;
      registeredCount: number;
    },
    tickets: TicketCategoryDto[],
    now: Date,
  ): EventCapacitySummaryDto {
    const remainingEventCapacity =
      event.maxCapacity !== null ? Math.max(0, event.maxCapacity - event.registeredCount) : null;

    const activeTickets = tickets.filter((t) => t.isActive);
    const allActiveSoldOut =
      activeTickets.length > 0 && activeTickets.every((t) => t.quantityRemaining <= 0);
    const isEventSoldOut =
      (remainingEventCapacity !== null && remainingEventCapacity <= 0) || allActiveSoldOut;

    let registrationAvailability: EventRegistrationAvailability = 'OPEN';

    if (event.status === 'CANCELLED') {
      registrationAvailability = 'CANCELLED';
    } else if (now > event.endAt) {
      registrationAvailability = 'COMPLETED';
    } else if (!event.registrationOpen) {
      registrationAvailability = 'CLOSED';
    } else if (event.registrationStartAt && now < event.registrationStartAt) {
      registrationAvailability = 'UPCOMING';
    } else if (event.registrationEndAt && now > event.registrationEndAt) {
      registrationAvailability = 'CLOSED';
    } else if (isEventSoldOut) {
      registrationAvailability = 'SOLD_OUT';
    } else if (
      event.registrationEndAt &&
      event.registrationEndAt.getTime() - now.getTime() <= 48 * 60 * 60 * 1000
    ) {
      registrationAvailability = 'CLOSING_SOON';
    }

    return {
      maxCapacity: event.maxCapacity,
      totalRegistered: event.registeredCount,
      remainingEventCapacity,
      isEventSoldOut,
      registrationAvailability,
    };
  }

  private serializeTicket(
    ticket: TicketCategory,
    eventOpen: boolean,
    now: Date,
  ): TicketCategoryDto {
    return {
      id: ticket.id,
      eventId: ticket.eventId,
      organizationId: ticket.organizationId,
      name: ticket.name,
      description: ticket.description,
      kind: ticket.kind,
      quantityTotal: ticket.quantityTotal,
      quantityRegistered: ticket.quantityRegistered,
      quantityRemaining: Math.max(0, ticket.quantityTotal - ticket.quantityRegistered),
      maxPerOrder: ticket.maxPerOrder,
      registrationStartAt: ticket.registrationStartAt?.toISOString() ?? null,
      registrationEndAt: ticket.registrationEndAt?.toISOString() ?? null,
      isActive: ticket.isActive,
      position: ticket.position,
      availabilityState: this.computeTicketAvailability(ticket, eventOpen, now),
      createdAt: ticket.createdAt.toISOString(),
      updatedAt: ticket.updatedAt.toISOString(),
    };
  }

  private async verifyOrgEvent(organizationId: string, eventId: string) {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    return event;
  }

  async listForEvent(organizationId: string, eventId: string) {
    const event = await this.verifyOrgEvent(organizationId, eventId);
    const rows = await this.prisma.ticketCategory.findMany({
      where: { eventId, organizationId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    const now = new Date();
    const eventOpen =
      event.status !== 'CANCELLED' &&
      event.registrationOpen &&
      (!event.registrationStartAt || now >= event.registrationStartAt) &&
      (!event.registrationEndAt || now <= event.registrationEndAt);

    const tickets = rows.map((r) => this.serializeTicket(r, eventOpen, now));
    const capacitySummary = this.computeEventCapacitySummary(event, tickets, now);
    return { tickets, capacitySummary };
  }

  async create(organizationId: string, eventId: string, input: CreateTicketInput) {
    await this.verifyOrgEvent(organizationId, eventId);
    const count = await this.prisma.ticketCategory.count({
      where: { eventId, organizationId },
    });

    await this.prisma.ticketCategory.create({
      data: {
        eventId,
        organizationId,
        name: input.name,
        description: input.description ?? null,
        kind: input.kind,
        quantityTotal: input.quantityTotal,
        maxPerOrder: input.maxPerOrder,
        registrationStartAt: input.registrationStartAt ? new Date(input.registrationStartAt) : null,
        registrationEndAt: input.registrationEndAt ? new Date(input.registrationEndAt) : null,
        isActive: input.isActive,
        position: input.position ?? count,
      },
    });

    return this.listForEvent(organizationId, eventId);
  }

  async update(
    organizationId: string,
    eventId: string,
    ticketId: string,
    input: UpdateTicketInput,
  ) {
    await this.verifyOrgEvent(organizationId, eventId);
    const existing = await this.prisma.ticketCategory.findFirst({
      where: { id: ticketId, eventId, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Ticket category not found');
    }

    if (input.quantityTotal !== undefined && input.quantityTotal < existing.quantityRegistered) {
      throw new BadRequestException(
        `Ticket quantity cannot be reduced below already registered count (${existing.quantityRegistered})`,
      );
    }

    const nextStart =
      input.registrationStartAt !== undefined
        ? input.registrationStartAt
          ? new Date(input.registrationStartAt)
          : null
        : existing.registrationStartAt;
    const nextEnd =
      input.registrationEndAt !== undefined
        ? input.registrationEndAt
          ? new Date(input.registrationEndAt)
          : null
        : existing.registrationEndAt;

    if (nextStart && nextEnd && nextEnd <= nextStart) {
      throw new BadRequestException('Registration end time must be after start time');
    }

    await this.prisma.ticketCategory.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.quantityTotal !== undefined ? { quantityTotal: input.quantityTotal } : {}),
        ...(input.maxPerOrder !== undefined ? { maxPerOrder: input.maxPerOrder } : {}),
        registrationStartAt: nextStart,
        registrationEndAt: nextEnd,
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.position !== undefined ? { position: input.position } : {}),
      },
    });

    return this.listForEvent(organizationId, eventId);
  }

  async remove(organizationId: string, eventId: string, ticketId: string) {
    await this.verifyOrgEvent(organizationId, eventId);
    const existing = await this.prisma.ticketCategory.findFirst({
      where: { id: ticketId, eventId, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Ticket category not found');
    }

    if (existing.quantityRegistered > 0) {
      throw new BadRequestException(
        'Ticket categories with existing registrations cannot be deleted. Deactivate it instead.',
      );
    }

    await this.prisma.ticketCategory.delete({ where: { id: existing.id } });
    return this.listForEvent(organizationId, eventId);
  }

  async updateEventCapacity(organizationId: string, eventId: string, maxCapacity: number | null) {
    const event = await this.verifyOrgEvent(organizationId, eventId);
    if (maxCapacity !== null && maxCapacity < event.registeredCount) {
      throw new BadRequestException(
        `Event capacity cannot be reduced below current registered count (${event.registeredCount})`,
      );
    }

    await this.prisma.event.update({
      where: { id: event.id },
      data: { maxCapacity },
    });

    return this.listForEvent(organizationId, eventId);
  }

  async listPublicTicketsBySlug(slug: string) {
    const eventDto = await this.eventsService.getPublicEventBySlug(slug);
    const event = await this.prisma.event.findUniqueOrThrow({
      where: { id: eventDto.id },
    });
    const rows = await this.prisma.ticketCategory.findMany({
      where: { eventId: event.id, isActive: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });

    const now = new Date();
    const eventOpen =
      event.status === 'PUBLISHED' &&
      event.registrationOpen &&
      (!event.registrationStartAt || now >= event.registrationStartAt) &&
      (!event.registrationEndAt || now <= event.registrationEndAt);

    const tickets = rows.map((r) => this.serializeTicket(r, eventOpen, now));
    const capacitySummary = this.computeEventCapacitySummary(event, tickets, now);
    return { tickets, capacitySummary };
  }
}
