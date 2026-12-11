import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';
import type {
  AttendanceStatsDto,
  CheckInVerificationResultDto,
  DigitalTicketDto,
  PerformCheckInInput,
} from '@gather/shared';
import { deriveQrPayload, hashToken } from '../../common/crypto/crypto.util';
import type { ApiEnv } from '../../config/env.validation';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class CheckInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService<ApiEnv, true>,
  ) {}

  private getQrSecret(): string {
    return this.configService.get('AUTH_SECRET', { infer: true }) || 'gather-dev-qr-secret-key';
  }

  async getPublicTicket(ticketReference: string, accessToken: string): Promise<DigitalTicketDto> {
    if (!accessToken) {
      throw new ForbiddenException('Ticket access token is required');
    }

    const ticket = await this.prisma.digitalTicket.findUnique({
      where: { ticketReference },
      include: {
        registration: {
          include: {
            ticketCategory: { select: { name: true } },
            event: {
              include: {
                organization: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Digital ticket not found');
    }

    if (hashToken(accessToken) !== ticket.accessTokenHash) {
      throw new ForbiddenException('Invalid ticket access token');
    }

    const reg = ticket.registration;
    const evt = reg.event;
    const qrPayload = deriveQrPayload(ticket.ticketReference, this.getQrSecret());
    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      color: { dark: '#17191c', light: '#ffffff' },
    });

    const venueSummary = [evt.venueName, evt.venueCity].filter(Boolean).join(', ') || null;

    return {
      ticketReference: ticket.ticketReference,
      registrationReference: reg.referenceCode,
      eventId: evt.id,
      eventTitle: evt.title,
      eventSlug: evt.slug,
      eventStartAt: evt.startAt.toISOString(),
      eventEndAt: evt.endAt.toISOString(),
      eventTimezone: evt.timezone,
      venueSummary,
      onlinePlatform: evt.onlinePlatform,
      organizationName: evt.organization.name,
      ticketName: reg.ticketCategory.name,
      quantity: reg.quantity,
      participantName: reg.participantName,
      status: reg.status,
      checkedIn: reg.checkedInAt !== null,
      checkedInAt: reg.checkedInAt?.toISOString() ?? null,
      qrDataUrl,
      qrPayload,
    };
  }

  async generateTicketPdf(ticketReference: string, accessToken: string): Promise<Buffer> {
    const ticket = await this.getPublicTicket(ticketReference, accessToken);
    const qrBuffer = await QRCode.toBuffer(ticket.qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#17191c', light: '#ffffff' },
    });

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 48 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err: Error) => reject(err));

      doc.fontSize(12).fillColor('#6c707a').text('GATHER · DIGITAL EVENT PASS');
      doc.moveDown(0.5);
      doc.fontSize(24).fillColor('#17191c').text(ticket.eventTitle);
      doc.moveDown(0.3);
      doc.fontSize(11).fillColor('#6c707a').text(`Hosted by ${ticket.organizationName}`);

      doc.moveDown(1.5);
      doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#ececec').stroke();
      doc.moveDown(1.2);

      const startY = doc.y;
      doc.fontSize(10).fillColor('#6c707a').text('ATTENDEE', 48, startY);
      doc
        .fontSize(14)
        .fillColor('#17191c')
        .text(ticket.participantName ?? 'Attendee', 48, startY + 14);

      doc
        .fontSize(10)
        .fillColor('#6c707a')
        .text('TICKET TIER', 48, startY + 48);
      doc
        .fontSize(13)
        .fillColor('#17191c')
        .text(`${ticket.ticketName} × ${ticket.quantity}`, 48, startY + 62);

      doc
        .fontSize(10)
        .fillColor('#6c707a')
        .text('DATE & TIME', 48, startY + 96);
      doc
        .fontSize(11)
        .fillColor('#17191c')
        .text(
          `${new Date(ticket.eventStartAt).toUTCString()} (${ticket.eventTimezone})`,
          48,
          startY + 110,
          {
            width: 280,
          },
        );

      doc
        .fontSize(10)
        .fillColor('#6c707a')
        .text('LOCATION', 48, startY + 146);
      doc
        .fontSize(11)
        .fillColor('#17191c')
        .text(ticket.venueSummary ?? ticket.onlinePlatform ?? 'See event page', 48, startY + 160, {
          width: 280,
        });

      doc
        .fontSize(10)
        .fillColor('#6c707a')
        .text('TICKET REFERENCE', 48, startY + 196);
      doc
        .fontSize(12)
        .fillColor('#17191c')
        .text(ticket.ticketReference, 48, startY + 210);

      doc
        .fontSize(10)
        .fillColor('#6c707a')
        .text('REGISTRATION ID', 48, startY + 236);
      doc
        .fontSize(11)
        .fillColor('#6c707a')
        .text(ticket.registrationReference, 48, startY + 250);

      doc.image(qrBuffer, 365, startY, { width: 170, height: 170 });
      doc
        .fontSize(9)
        .fillColor('#6c707a')
        .text('Present this QR code at venue check-in.', 365, startY + 180, {
          width: 170,
          align: 'center',
        });

      doc.moveDown(4);
      doc
        .fontSize(9)
        .fillColor('#6c707a')
        .text(
          'Instructions: This pass is unique to your registration and valid for single check-in verification.',
          48,
          startY + 300,
          { width: 499 },
        );

      doc.end();
    });
  }

  private async resolveTicketByCode(organizationId: string, rawCode: string) {
    const code = rawCode.trim();
    const isQrToken = code.startsWith('GTH1.');

    const ticket = await this.prisma.digitalTicket.findFirst({
      where: isQrToken
        ? { qrTokenHash: hashToken(code), organizationId }
        : {
            organizationId,
            OR: [{ ticketReference: code }, { registration: { referenceCode: code } }],
          },
      include: {
        registration: {
          include: {
            ticketCategory: { select: { name: true } },
            checkInRecord: true,
          },
        },
      },
    });

    return ticket;
  }

  async verifyCode(
    organizationId: string,
    eventId: string,
    rawCode: string,
  ): Promise<CheckInVerificationResultDto> {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId },
      select: { id: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const ticket = await this.resolveTicketByCode(organizationId, rawCode);
    if (!ticket) {
      return {
        outcome: 'INVALID',
        message: 'Ticket or registration code not found.',
      };
    }

    const reg = ticket.registration;
    const summary = {
      ticketReference: ticket.ticketReference,
      registrationReference: reg.referenceCode,
      participantName: reg.participantName,
      participantEmail: reg.participantEmail,
      ticketName: reg.ticketCategory.name,
      quantity: reg.quantity,
      checkedInAt: reg.checkedInAt?.toISOString() ?? null,
      staffName: reg.checkInRecord?.staffName ?? null,
    };

    if (ticket.eventId !== eventId) {
      return {
        outcome: 'EVENT_MISMATCH',
        message: 'This ticket belongs to a different event.',
        ticket: summary,
      };
    }

    if (reg.status === 'CANCELLED') {
      return {
        outcome: 'CANCELLED',
        message: 'This registration has been cancelled.',
        ticket: summary,
      };
    }

    if (reg.checkedInAt !== null || reg.checkInRecord !== null) {
      return {
        outcome: 'ALREADY_CHECKED_IN',
        message: `Already checked in at ${reg.checkedInAt?.toLocaleString() ?? 'earlier'}.`,
        ticket: summary,
      };
    }

    return {
      outcome: 'VALID',
      message: 'Valid ticket ready for check-in.',
      ticket: summary,
    };
  }

  async performCheckIn(
    organizationId: string,
    eventId: string,
    staffUserId: string,
    staffName: string,
    input: PerformCheckInInput,
  ): Promise<CheckInVerificationResultDto> {
    const verification = await this.verifyCode(organizationId, eventId, input.code);
    if (verification.outcome !== 'VALID' || !verification.ticket) {
      return verification;
    }

    const ticketRef = verification.ticket.ticketReference;

    const result = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.digitalTicket.findFirst({
        where: { ticketReference: ticketRef, eventId, organizationId },
        include: {
          registration: {
            include: {
              ticketCategory: { select: { name: true } },
              checkInRecord: true,
            },
          },
        },
      });

      if (!ticket) {
        return {
          outcome: 'INVALID' as const,
          message: 'Ticket not found.',
        };
      }

      // Atomic conditional update prevents concurrent duplicate check-in
      const updatedCount = await tx.$executeRaw`
        UPDATE "registrations"
        SET "checked_in_at" = NOW(),
            "updated_at" = NOW()
        WHERE "id" = ${ticket.registrationId}::uuid
          AND "event_id" = ${eventId}::uuid
          AND "organization_id" = ${organizationId}::uuid
          AND "status" = 'CONFIRMED'
          AND "checked_in_at" IS NULL
      `;

      if (updatedCount === 0) {
        const refreshed = await tx.registration.findUnique({
          where: { id: ticket.registrationId },
          include: { checkInRecord: true, ticketCategory: { select: { name: true } } },
        });
        return {
          outcome: 'ALREADY_CHECKED_IN' as const,
          message: 'Attendee has already been checked in.',
          ticket: {
            ticketReference: ticket.ticketReference,
            registrationReference: ticket.registration.referenceCode,
            participantName: ticket.registration.participantName,
            participantEmail: ticket.registration.participantEmail,
            ticketName: ticket.registration.ticketCategory.name,
            quantity: ticket.registration.quantity,
            checkedInAt: refreshed?.checkedInAt?.toISOString() ?? null,
            staffName: refreshed?.checkInRecord?.staffName ?? null,
          },
        };
      }

      const checkIn = await tx.checkInRecord.create({
        data: {
          registrationId: ticket.registrationId,
          digitalTicketId: ticket.id,
          eventId,
          organizationId,
          staffUserId,
          staffName,
          method: input.method,
        },
      });

      return {
        outcome: 'CHECKED_IN' as const,
        message: 'Check-in confirmed.',
        ticket: {
          ticketReference: ticket.ticketReference,
          registrationReference: ticket.registration.referenceCode,
          participantName: ticket.registration.participantName,
          participantEmail: ticket.registration.participantEmail,
          ticketName: ticket.registration.ticketCategory.name,
          quantity: ticket.registration.quantity,
          checkedInAt: checkIn.checkedInAt.toISOString(),
          staffName: checkIn.staffName,
        },
      };
    });

    return result;
  }

  async getAttendanceStats(organizationId: string, eventId: string): Promise<AttendanceStatsDto> {
    const event = await this.prisma.event.findFirst({
      where: { id: eventId, organizationId },
      select: { id: true },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    const [totalEligible, checkedInCount, recentRows] = await Promise.all([
      this.prisma.registration.count({
        where: { eventId, organizationId, status: 'CONFIRMED' },
      }),
      this.prisma.registration.count({
        where: { eventId, organizationId, status: 'CONFIRMED', checkedInAt: { not: null } },
      }),
      this.prisma.checkInRecord.findMany({
        where: { eventId, organizationId },
        include: {
          digitalTicket: { select: { ticketReference: true } },
          registration: {
            select: {
              referenceCode: true,
              participantName: true,
              ticketCategory: { select: { name: true } },
            },
          },
        },
        orderBy: { checkedInAt: 'desc' },
        take: 25,
      }),
    ]);

    const pendingCount = Math.max(0, totalEligible - checkedInCount);
    const attendanceRatePercent =
      totalEligible > 0 ? Math.round((checkedInCount / totalEligible) * 100) : 0;

    return {
      totalEligible,
      checkedInCount,
      pendingCount,
      attendanceRatePercent,
      recentCheckIns: recentRows.map((row) => ({
        id: row.id,
        ticketReference: row.digitalTicket.ticketReference,
        registrationReference: row.registration.referenceCode,
        participantName: row.registration.participantName,
        ticketName: row.registration.ticketCategory.name,
        method: row.method,
        staffName: row.staffName,
        checkedInAt: row.checkedInAt.toISOString(),
      })),
    };
  }
}
