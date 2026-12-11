import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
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

describe('Phase 06 — Ticket & Capacity Management (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const emailA = `tkt-a-${suffix}@gather.test`;
  const emailB = `tkt-b-${suffix}@gather.test`;
  const password = 'TicketPassword123!';

  let cookiesA = '';
  let csrfA = '';
  let cookiesB = '';
  let eventId = '';
  let eventSlug = '';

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

    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ticket Owner A',
        email: emailA,
        password,
        organizationName: `Ticket Org A ${suffix}`,
      })
      .expect(201);
    csrfA = extractCookie(regA.headers['set-cookie'], 'gather_csrf');
    cookiesA = `gather_session=${extractCookie(regA.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrfA}`;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ticket Owner B',
        email: emailB,
        password,
        organizationName: `Ticket Org B ${suffix}`,
      })
      .expect(201);
    cookiesB = `gather_session=${extractCookie(regB.headers['set-cookie'], 'gather_session')}; gather_csrf=${extractCookie(regB.headers['set-cookie'], 'gather_csrf')}`;

    const evtRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        title: `Ticketed Event ${suffix}`,
        type: 'OFFLINE',
        startAt: '2027-11-10T09:00:00.000Z',
        endAt: '2027-11-10T17:00:00.000Z',
        timezone: 'America/New_York',
      })
      .expect(201);

    eventId = evtRes.body.event.id;
    eventSlug = evtRes.body.event.slug;
  });

  afterAll(async () => {
    await prisma.emailOutbox.deleteMany({ where: { toEmail: { in: [emailA, emailB] } } });
    await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await prisma.organization.deleteMany({ where: { slug: { contains: suffix } } });
    await app.close();
  });

  it('creates, edits, and computes availability windows for ticket categories', async () => {
    const createRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        name: 'General Pass',
        description: 'Main conference access',
        quantityTotal: 100,
        maxPerOrder: 2,
      })
      .expect(201);

    expect(createRes.body.tickets).toHaveLength(1);
    expect(createRes.body.tickets[0].availabilityState).toBe('OPEN');
    expect(createRes.body.tickets[0].quantityRemaining).toBe(100);

    // Create upcoming ticket
    const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const upcomingRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        name: 'Late Pass',
        quantityTotal: 50,
        registrationStartAt: futureStart,
      })
      .expect(201);

    const lateTicket = upcomingRes.body.tickets.find(
      (t: { name: string }) => t.name === 'Late Pass',
    );
    expect(lateTicket.availabilityState).toBe('UPCOMING');

    // Update event maxCapacity
    const capRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/capacity`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ maxCapacity: 120 })
      .expect(200);
    expect(capRes.body.capacitySummary.maxCapacity).toBe(120);
    expect(capRes.body.capacitySummary.remainingEventCapacity).toBe(120);
  });

  it('prevents deleting tickets with existing registrations and rejects reducing below registered', async () => {
    const listRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', cookiesA)
      .expect(200);
    const generalId = listRes.body.tickets[0].id as string;

    // Simulate 5 registered seats
    await prisma.ticketCategory.update({
      where: { id: generalId },
      data: { quantityRegistered: 5 },
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/tickets/${generalId}`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ quantityTotal: 3 })
      .expect(400);

    await request(app.getHttpServer())
      .delete(`/api/v1/events/${eventId}/tickets/${generalId}`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(400);

    // Reset simulated count
    await prisma.ticketCategory.update({
      where: { id: generalId },
      data: { quantityRegistered: 0 },
    });
  });

  it('enforces tenant isolation and exposes public tickets only when published', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', cookiesB)
      .expect(404);

    // Draft event public tickets must return 404
    await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}/tickets`)
      .expect(404);

    // Publish event
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(200);

    const pubRes = await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}/tickets`)
      .expect(200);
    expect(pubRes.body.tickets.length).toBeGreaterThanOrEqual(2);
    expect(pubRes.body.capacitySummary.registrationAvailability).toBe('OPEN');
  });
});
