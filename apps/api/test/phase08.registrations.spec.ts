import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { RegistrationFieldDto } from '@gather/shared';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/database/prisma.service';

function extractCookie(setCookies: string[] | string | undefined, name: string): string {
  const list = Array.isArray(setCookies) ? setCookies : setCookies ? [setCookies] : [];
  const prefix = `${name}=`;
  const match = list.find((c) => c.startsWith(prefix));
  if (!match) return '';
  return match.slice(prefix.length).split(';')[0] ?? '';
}

describe('Phase 08 — Participant Registration, Concurrency & Idempotency (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const ownerEmail = `reg-owner-${suffix}@gather.test`;
  const password = 'RegisterPassword123!';

  let cookies = '';
  let csrf = '';
  let eventId = '';
  let eventSlug = '';
  let limitedTicketId = '';
  let nameFieldId = '';
  let emailFieldId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.setGlobalPrefix('api/v1');
    await app.init();

    prisma = app.get(PrismaService);

    const regOrg = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Reg Owner',
        email: ownerEmail,
        password,
        organizationName: `Reg Org ${suffix}`,
      })
      .expect(201);
    csrf = extractCookie(regOrg.headers['set-cookie'], 'gather_csrf');
    cookies = `gather_session=${extractCookie(regOrg.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrf}`;

    const evtRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({
        title: `Concurrent Summit ${suffix}`,
        type: 'OFFLINE',
        venueName: 'Moscone West',
        venueCity: 'San Francisco',
        startAt: '2027-11-14T09:00:00.000Z',
        endAt: '2027-11-14T17:00:00.000Z',
        timezone: 'America/Los_Angeles',
      })
      .expect(201);

    eventId = evtRes.body.event.id;
    eventSlug = evtRes.body.event.slug;

    // Load auto-created form fields
    const formRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookies)
      .expect(200);
    const fields = formRes.body.form.fields as RegistrationFieldDto[];
    nameFieldId = fields.find((f) => f.type === 'SHORT_TEXT')!.id;
    emailFieldId = fields.find((f) => f.type === 'EMAIL')!.id;

    // Create a ticket tier with quantityTotal = 2
    const tktRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({
        name: 'Limited VIP',
        quantityTotal: 2,
        maxPerOrder: 1,
      })
      .expect(201);
    limitedTicketId = tktRes.body.tickets[0].id;

    // Publish event
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .expect(200);
  });

  afterAll(async () => {
    await prisma.emailOutbox.deleteMany({
      where: {
        OR: [{ toEmail: ownerEmail }, { toEmail: { contains: `@participant-${suffix}.test` } }],
      },
    });
    await prisma.user.deleteMany({ where: { email: ownerEmail } });
    await prisma.organization.deleteMany({ where: { slug: { contains: suffix } } });
    await app.close();
  });

  it('rejects invalid form submissions before allocating capacity', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: limitedTicketId,
        quantity: 1,
        idempotencyKey: `invalid-form-${suffix}`,
        responses: {
          [nameFieldId]: 'Maya Lin',
          [emailFieldId]: 'not-an-email',
        },
      })
      .expect(400);

    const tkt = await prisma.ticketCategory.findUniqueOrThrow({ where: { id: limitedTicketId } });
    expect(tkt.quantityRegistered).toBe(0);
  });

  it('creates registration, enforces idempotency, and detects conflicting key reuse', async () => {
    const participantEmail = `maya@participant-${suffix}.test`;
    const idempotencyKey = `idem-key-1-${suffix}`;

    const first = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: limitedTicketId,
        quantity: 1,
        idempotencyKey,
        responses: {
          [nameFieldId]: 'Maya Lin',
          [emailFieldId]: participantEmail,
        },
      })
      .expect(201);

    expect(first.body.confirmation.referenceCode).toMatch(/^GTH-\d{4}-[A-Z0-9]+$/);
    expect(first.body.confirmation.participantEmail).toBe(participantEmail);

    // Same key + same payload => idempotent replay, no duplicate capacity consumed
    const replay = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: limitedTicketId,
        quantity: 1,
        idempotencyKey,
        responses: {
          [nameFieldId]: 'Maya Lin',
          [emailFieldId]: participantEmail,
        },
      })
      .expect(201);

    expect(replay.body.confirmation.registrationId).toBe(first.body.confirmation.registrationId);
    expect(replay.body.confirmation.idempotentReplay).toBe(true);

    const tkt = await prisma.ticketCategory.findUniqueOrThrow({ where: { id: limitedTicketId } });
    expect(tkt.quantityRegistered).toBe(1);

    // Same key + different payload => 409 Conflict
    await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: limitedTicketId,
        quantity: 1,
        idempotencyKey,
        responses: {
          [nameFieldId]: 'Different Person',
          [emailFieldId]: participantEmail,
        },
      })
      .expect(409);

    // Verify confirmation email was queued in EmailOutbox
    const outbox = await prisma.emailOutbox.findFirst({
      where: { toEmail: participantEmail, template: 'REGISTRATION_CONFIRMATION' },
    });
    expect(outbox).toBeTruthy();
  });

  it('enforces capacity under concurrent simultaneous requests (no overbooking)', async () => {
    // 1 of 2 seats remains; fire 5 concurrent registration requests
    const attempts = Array.from({ length: 5 }, (_, idx) =>
      request(app.getHttpServer())
        .post(`/api/v1/public/events/${eventSlug}/register`)
        .send({
          ticketCategoryId: limitedTicketId,
          quantity: 1,
          idempotencyKey: `concurrent-${idx}-${suffix}`,
          responses: {
            [nameFieldId]: `Concurrent User ${idx}`,
            [emailFieldId]: `user${idx}@participant-${suffix}.test`,
          },
        }),
    );

    const results = await Promise.all(attempts);
    const successes = results.filter((r) => r.status === 201);
    const failures = results.filter((r) => r.status === 400);

    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(4);

    const tkt = await prisma.ticketCategory.findUniqueOrThrow({ where: { id: limitedTicketId } });
    expect(tkt.quantityRegistered).toBe(2);

    const evt = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(evt.registeredCount).toBe(2);
  });

  it('rejects registrations when event is cancelled', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/cancel`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({ reason: 'Weather' })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: limitedTicketId,
        quantity: 1,
        idempotencyKey: `after-cancel-${suffix}`,
        responses: {
          [nameFieldId]: 'Late User',
          [emailFieldId]: `late@participant-${suffix}.test`,
        },
      })
      .expect(400);
  });
});
