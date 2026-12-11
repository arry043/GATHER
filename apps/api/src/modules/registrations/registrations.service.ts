import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import {
  validateFormSubmission,
  type CancelRegistrationInput,
  type JoinWaitlistInput,
  type RegistrationConfirmationDto,
  type SubmitRegistrationInput,
} from '@gather/shared';
import { deriveQrPayload, generateOpaqueToken, hashToken } from '../../common/crypto/crypto.util';
import type { ApiEnv } from '../../config/env.validation';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import { FormBuilderService } from '../form-builder/form-builder.service';

@Injectable()
export class RegistrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<ApiEnv, true>,
    private readonly formBuilderService: FormBuilderService,
    private readonly emailService: EmailService,
  ) {}

  private buildReferenceCode(): string {
    const year = new Date().getUTCFullYear();
    const token = generateOpaqueToken(3).toUpperCase();
    return `GTH-${year}-${token}`;
  }

  private buildConfirmationDto(
    reg: {
      id: string;
      referenceCode: string;
      status: 'CONFIRMED' | 'CANCELLED';
      quantity: number;
      participantName: string | null;
      participantEmail: string | null;
      submittedAt: Date;
    },
    event: {
      id: string;
      title: string;
      slug: string;
      startAt: Date;
      endAt: Date;
      timezone: string;
      venueName: string | null;
      venueCity: string | null;
      onlinePlatform: string | null;
    },
    ticketName: string,
    idempotentReplay = false,
    ticketReference?: string,
    ticketAccessToken?: string,
  ): RegistrationConfirmationDto {
    const venueSummary = [event.venueName, event.venueCity].filter(Boolean).join(', ') || null;
    return {
      registrationId: reg.id,
      referenceCode: reg.referenceCode,
      status: reg.status,
      eventId: event.id,
      eventTitle: event.title,
      eventSlug: event.slug,
      eventStartAt: event.startAt.toISOString(),
      eventEndAt: event.endAt.toISOString(),
      eventTimezone: event.timezone,
      venueSummary,
      onlinePlatform: event.onlinePlatform,
      ticketName,
      quantity: reg.quantity,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      submittedAt: reg.submittedAt.toISOString(),
      ...(ticketReference ? { ticketReference } : {}),
      ...(ticketAccessToken ? { ticketAccessToken } : {}),
      ...(idempotentReplay ? { idempotentReplay: true } : {}),
    };
  }

  async registerForPublicEvent(
    slug: string,
    input: SubmitRegistrationInput,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<RegistrationConfirmationDto> {
    const event = await this.prisma.event.findUnique({
      where: { slug },
    });

    if (!event || event.status === 'DRAFT') {
      throw new NotFoundException('Published event not found');
    }

    if (event.status === 'CANCELLED') {
      throw new BadRequestException(
        'This event has been cancelled and is not accepting registrations',
      );
    }

    const now = new Date();
    if (!event.registrationOpen) {
      throw new BadRequestException('Registration is currently closed for this event');
    }
    if (event.registrationStartAt && now < event.registrationStartAt) {
      throw new BadRequestException('Registration has not opened yet for this event');
    }
    if (event.registrationEndAt && now > event.registrationEndAt) {
      throw new BadRequestException('Registration has closed for this event');
    }
    if (now > event.endAt) {
      throw new BadRequestException('This event has already ended');
    }

    const requestHash = hashToken(
      JSON.stringify({
        ticketCategoryId: input.ticketCategoryId,
        quantity: input.quantity,
        responses: input.responses,
      }),
    );

    // Check idempotency before running full validation/transaction
    const existingIdempotent = await this.prisma.registration.findUnique({
      where: {
        eventId_idempotencyKey: {
          eventId: event.id,
          idempotencyKey: input.idempotencyKey,
        },
      },
      include: {
        ticketCategory: { select: { name: true } },
        digitalTicket: { select: { ticketReference: true } },
      },
    });

    if (existingIdempotent) {
      if (existingIdempotent.requestHash !== requestHash) {
        throw new ConflictException(
          'Idempotency key has already been used with a different registration request',
        );
      }
      return this.buildConfirmationDto(
        existingIdempotent,
        event,
        existingIdempotent.ticketCategory.name,
        true,
        existingIdempotent.digitalTicket?.ticketReference,
      );
    }

    // Load form and validate submission against authoritative server configuration
    const form = await this.formBuilderService.getOrCreate(event.organizationId, event.id);
    const validation = validateFormSubmission(form.fields, input.responses);
    if (!validation.valid) {
      throw new BadRequestException({
        message: validation.errors[0]?.message ?? 'Registration form validation failed',
        errors: validation.errors.map((e) => ({
          field: e.fieldId,
          message: e.message,
        })),
      });
    }

    const visibleFields = form.fields.filter((f) => f.visible);
    const nameField = visibleFields.find((f) => f.type === 'SHORT_TEXT');
    const emailField = visibleFields.find((f) => f.type === 'EMAIL');
    const phoneField = visibleFields.find((f) => f.type === 'PHONE');
    const participantName =
      nameField && typeof validation.normalized[nameField.id] === 'string'
        ? (validation.normalized[nameField.id] as string)
        : null;
    const participantEmail =
      emailField && typeof validation.normalized[emailField.id] === 'string'
        ? (validation.normalized[emailField.id] as string)
        : null;
    const participantPhone =
      phoneField && typeof validation.normalized[phoneField.id] === 'string'
        ? (validation.normalized[phoneField.id] as string)
        : null;

    const result = await this.prisma.$transaction(async (tx) => {
      // Re-check idempotency inside transaction
      const insideIdempotent = await tx.registration.findUnique({
        where: {
          eventId_idempotencyKey: {
            eventId: event.id,
            idempotencyKey: input.idempotencyKey,
          },
        },
        include: {
          ticketCategory: { select: { name: true } },
          digitalTicket: { select: { ticketReference: true } },
        },
      });
      if (insideIdempotent) {
        if (insideIdempotent.requestHash !== requestHash) {
          throw new ConflictException(
            'Idempotency key has already been used with a different registration request',
          );
        }
        return {
          registration: insideIdempotent,
          ticketName: insideIdempotent.ticketCategory.name,
          ticketReference: insideIdempotent.digitalTicket?.ticketReference,
          ticketAccessToken: undefined as string | undefined,
          outboxId: null as string | null,
          replay: true,
        };
      }

      const ticket = await tx.ticketCategory.findFirst({
        where: { id: input.ticketCategoryId, eventId: event.id },
      });
      if (!ticket || !ticket.isActive) {
        throw new BadRequestException('Selected ticket category is not available');
      }
      if (input.quantity > ticket.maxPerOrder) {
        throw new BadRequestException(
          `You can register at most ${ticket.maxPerOrder} ticket(s) per submission for ${ticket.name}`,
        );
      }

      // Atomic capacity check & increment on TicketCategory
      const ticketUpdated = await tx.$executeRaw`
        UPDATE "ticket_categories"
        SET "quantity_registered" = "quantity_registered" + ${input.quantity},
            "updated_at" = NOW()
        WHERE "id" = ${ticket.id}::uuid
          AND "event_id" = ${event.id}::uuid
          AND "is_active" = true
          AND ("registration_start_at" IS NULL OR "registration_start_at" <= NOW())
          AND ("registration_end_at" IS NULL OR "registration_end_at" >= NOW())
          AND ("quantity_registered" + ${input.quantity}) <= "quantity_total"
      `;

      if (ticketUpdated === 0) {
        throw new BadRequestException(
          `${ticket.name} is sold out or outside its registration window`,
        );
      }

      // Atomic capacity check & increment on Event
      const eventUpdated = await tx.$executeRaw`
        UPDATE "events"
        SET "registered_count" = "registered_count" + ${input.quantity},
            "updated_at" = NOW()
        WHERE "id" = ${event.id}::uuid
          AND "status" = 'PUBLISHED'
          AND ("max_capacity" IS NULL OR ("registered_count" + ${input.quantity}) <= "max_capacity")
      `;

      if (eventUpdated === 0) {
        throw new BadRequestException('Event has reached its maximum registration capacity');
      }

      const referenceCode = this.buildReferenceCode();
      const registration = await tx.registration.create({
        data: {
          referenceCode,
          eventId: event.id,
          organizationId: event.organizationId,
          ticketCategoryId: ticket.id,
          quantity: input.quantity,
          participantName,
          participantEmail,
          participantPhone,
          status: 'CONFIRMED',
          idempotencyKey: input.idempotencyKey,
          requestHash,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          responses: {
            create: visibleFields.map((field) => ({
              fieldId: field.id,
              fieldLabel: field.label,
              fieldType: field.type,
              valueJson: (validation.normalized[field.id] ?? null) as Prisma.InputJsonValue,
            })),
          },
        },
      });

      const ticketReference = `TKT-${new Date().getUTCFullYear()}-${generateOpaqueToken(4).toUpperCase()}`;
      const authSecret =
        this.configService.get('AUTH_SECRET', { infer: true }) || 'gather-dev-qr-secret-key';
      const qrPayload = deriveQrPayload(ticketReference, authSecret);
      const ticketAccessToken = generateOpaqueToken(24);

      await tx.digitalTicket.create({
        data: {
          registrationId: registration.id,
          eventId: event.id,
          organizationId: event.organizationId,
          ticketReference,
          qrTokenHash: hashToken(qrPayload),
          accessTokenHash: hashToken(ticketAccessToken),
        },
      });

      let outboxId: string | null = null;
      if (participantEmail) {
        const appUrl = this.configService.get('APP_URL', { infer: true });
        const eventUrl = `${appUrl}/event/${event.slug}`;
        const ticketUrl = `${appUrl}/tickets/${encodeURIComponent(ticketReference)}?token=${encodeURIComponent(ticketAccessToken)}`;
        const venueLine =
          [event.venueName, event.venueCity].filter(Boolean).join(', ') ||
          event.onlinePlatform ||
          'See event page';

        const outbox = await tx.emailOutbox.create({
          data: {
            toEmail: participantEmail,
            subject: `Registration confirmed: ${event.title} (${referenceCode})`,
            template: 'REGISTRATION_CONFIRMATION',
            status: 'PENDING',
            provider: this.configService.get('RESEND_API_KEY', { infer: true })
              ? 'RESEND'
              : 'DEV_OUTBOX',
            payload: {
              referenceCode,
              ticketReference,
              ticketUrl,
              eventTitle: event.title,
              eventUrl,
              ticketName: ticket.name,
              quantity: input.quantity,
              text: [
                `Hello ${participantName ?? 'Attendee'},`,
                '',
                `Your registration for ${event.title} is confirmed.`,
                `Registration Reference: ${referenceCode}`,
                `Digital Ticket: ${ticketReference}`,
                `Ticket: ${ticket.name} x ${input.quantity}`,
                `Date: ${event.startAt.toISOString()} (${event.timezone})`,
                `Location: ${venueLine}`,
                `View & Download Ticket: ${ticketUrl}`,
                `Event Page: ${eventUrl}`,
              ].join('\n'),
              html: `<p>Hello ${participantName ?? 'Attendee'},</p><p>Your registration for <strong>${event.title}</strong> is confirmed.</p><ul><li>Registration Reference: <strong>${referenceCode}</strong></li><li>Ticket Reference: <strong>${ticketReference}</strong></li><li>Ticket: ${ticket.name} &times; ${input.quantity}</li><li>Location: ${venueLine}</li></ul><p><a href="${ticketUrl}">View &amp; download digital ticket</a> | <a href="${eventUrl}">Event details</a></p>`,
            },
          },
        });
        outboxId = outbox.id;
      }

      return {
        registration,
        ticketName: ticket.name,
        ticketReference,
        ticketAccessToken,
        outboxId,
        replay: false,
      };
    });

    // Fire-and-forget outbox dispatch; never roll back committed registration if email fails
    if (result.outboxId) {
      void this.emailService.dispatchOutboxById(result.outboxId);
    }

    return this.buildConfirmationDto(
      result.registration,
      event,
      result.ticketName,
      result.replay,
      result.ticketReference,
      result.ticketAccessToken,
    );
  }

  async cancelRegistration(
    organizationId: string,
    eventId: string,
    registrationId: string,
    actorUserId: string,
    actorName: string,
    input: CancelRegistrationInput,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const reg = await tx.registration.findFirst({
        where: { id: registrationId, eventId, organizationId },
        include: {
          event: { select: { title: true } },
          ticketCategory: { select: { name: true } },
        },
      });
      if (!reg) throw new NotFoundException('Registration not found');

      // Atomic status transition CONFIRMED -> CANCELLED prevents double capacity restoration
      const updatedCount = await tx.$executeRaw`
        UPDATE "registrations"
        SET "status" = 'CANCELLED', "updated_at" = NOW()
        WHERE "id" = ${reg.id}::uuid
          AND "organization_id" = ${organizationId}::uuid
          AND "status" = 'CONFIRMED'
      `;
      if (updatedCount === 0) {
        throw new BadRequestException('Registration is already cancelled');
      }

      await tx.$executeRaw`
        UPDATE "ticket_categories"
        SET "quantity_registered" = GREATEST(0, "quantity_registered" - ${reg.quantity}),
            "updated_at" = NOW()
        WHERE "id" = ${reg.ticketCategoryId}::uuid
      `;

      await tx.$executeRaw`
        UPDATE "events"
        SET "registered_count" = GREATEST(0, "registered_count" - ${reg.quantity}),
            "updated_at" = NOW()
        WHERE "id" = ${reg.eventId}::uuid
      `;

      await tx.activityLog.create({
        data: {
          organizationId,
          actorUserId,
          actorName,
          action: 'CANCEL_REGISTRATION',
          targetType: 'REGISTRATION',
          targetId: reg.id,
          metadata: {
            referenceCode: reg.referenceCode,
            reason: input.reason ?? null,
          },
        },
      });

      let outboxId: string | null = null;
      if (reg.participantEmail) {
        const outbox = await tx.emailOutbox.create({
          data: {
            toEmail: reg.participantEmail,
            subject: `Registration cancelled: ${reg.event.title} (${reg.referenceCode})`,
            template: 'REGISTRATION_CONFIRMATION',
            status: 'PENDING',
            provider: this.configService.get('RESEND_API_KEY', { infer: true })
              ? 'RESEND'
              : 'DEV_OUTBOX',
            payload: {
              text: `Your registration (${reg.referenceCode}) for ${reg.event.title} has been cancelled.${input.reason ? ` Reason: ${input.reason}` : ''}`,
              html: `<p>Your registration (<strong>${reg.referenceCode}</strong>) for ${reg.event.title} has been cancelled.</p>`,
            },
          },
        });
        outboxId = outbox.id;
      }

      return { reg, outboxId };
    });

    if (result.outboxId) {
      void this.emailService.dispatchOutboxById(result.outboxId);
    }

    return { cancelled: true, registrationId: result.reg.id };
  }

  async joinWaitlist(slug: string, input: JoinWaitlistInput) {
    const event = await this.prisma.event.findFirst({
      where: { slug, status: 'PUBLISHED' },
    });
    if (!event) throw new NotFoundException('Published event not found');

    const existing = await this.prisma.waitlistEntry.findUnique({
      where: { eventId_email: { eventId: event.id, email: input.email } },
    });
    if (existing) {
      throw new ConflictException('You are already on the waitlist for this event');
    }

    const count = await this.prisma.waitlistEntry.count({ where: { eventId: event.id } });
    const entry = await this.prisma.waitlistEntry.create({
      data: {
        eventId: event.id,
        organizationId: event.organizationId,
        ticketCategoryId: input.ticketCategoryId ?? null,
        email: input.email,
        fullName: input.fullName,
        status: 'WAITING',
        position: count + 1,
      },
    });

    return { entry };
  }

  async listWaitlist(organizationId: string, eventId: string) {
    const items = await this.prisma.waitlistEntry.findMany({
      where: { eventId, organizationId },
      orderBy: [{ position: 'asc' }],
    });
    return { items };
  }

  async promoteWaitlistEntry(organizationId: string, eventId: string, entryId: string) {
    const entry = await this.prisma.waitlistEntry.findFirst({
      where: { id: entryId, eventId, organizationId },
    });
    if (!entry) throw new NotFoundException('Waitlist entry not found');
    if (entry.status !== 'WAITING') {
      throw new BadRequestException('Only waiting entries can be promoted');
    }

    const event = await this.prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    const updated = await this.prisma.waitlistEntry.update({
      where: { id: entry.id },
      data: { status: 'PROMOTED', promotedAt: new Date() },
    });

    const appUrl = this.configService.get('APP_URL', { infer: true });
    await this.emailService.sendEmail({
      to: entry.email,
      subject: `Spot available for ${event.title}`,
      template: 'REGISTRATION_CONFIRMATION',
      text: `Hello ${entry.fullName}, a spot has opened for ${event.title}. Register now at ${appUrl}/event/${event.slug}`,
      html: `<p>Hello ${entry.fullName},</p><p>A spot has opened for <strong>${event.title}</strong>. <a href="${appUrl}/event/${event.slug}">Complete your registration</a>.</p>`,
    });

    return { entry: updated };
  }
}
