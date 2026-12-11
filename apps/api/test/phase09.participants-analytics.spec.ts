import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { RegistrationFieldDto } from '@gather/shared';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/database/prisma.service';
import { escapeCsvCell } from '../src/modules/participants/participants.service';

function extractCookie(setCookies: string[] | string | undefined, name: string): string {
  const list = Array.isArray(setCookies) ? setCookies : setCookies ? [setCookies] : [];
  const prefix = `${name}=`;
  const match = list.find((c) => c.startsWith(prefix));
  if (!match) return '';
  return match.slice(prefix.length).split(';')[0] ?? '';
}

describe('Phase 09 — Participant Management & Analytics (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const emailA = `part-a-${suffix}@gather.test`;
  const emailB = `part-b-${suffix}@gather.test`;
  const password = 'ParticipantPassword123!';

  let cookiesA = '';
  let csrfA = '';
  let cookiesB = '';
  let eventId = '';
  let eventSlug = '';
  let regId = '';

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
        fullName: 'Part Owner A',
        email: emailA,
        password,
        organizationName: `Part Org A ${suffix}`,
      })
      .expect(201);
    csrfA = extractCookie(regA.headers['set-cookie'], 'gather_csrf');
    cookiesA = `gather_session=${extractCookie(regA.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrfA}`;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Part Owner B',
        email: emailB,
        password,
        organizationName: `Part Org B ${suffix}`,
      })
      .expect(201);
    cookiesB = `gather_session=${extractCookie(regB.headers['set-cookie'], 'gather_session')}; gather_csrf=${extractCookie(regB.headers['set-cookie'], 'gather_csrf')}`;

    const evtRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        title: `Analytics Summit ${suffix}`,
        type: 'OFFLINE',
        startAt: '2027-11-20T09:00:00.000Z',
        endAt: '2027-11-20T17:00:00.000Z',
        timezone: 'UTC',
      })
      .expect(201);
    eventId = evtRes.body.event.id;
    eventSlug = evtRes.body.event.slug;

    const formRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookiesA)
      .expect(200);
    const fields = formRes.body.form.fields as RegistrationFieldDto[];
    const nameId = fields.find((f) => f.type === 'SHORT_TEXT')!.id;
    const emailId = fields.find((f) => f.type === 'EMAIL')!.id;

    const tktRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ name: 'General Pass', quantityTotal: 50, maxPerOrder: 2 })
      .expect(201);
    const ticketId = tktRes.body.tickets[0].id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(200);

    // Create 2 registrations (one with formula-injection attempt in name)
    const r1 = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        quantity: 2,
        idempotencyKey: `p9-reg-1-${suffix}`,
        responses: {
          [nameId]: '=cmd|"/C calc"!A0',
          [emailId]: `formula-${suffix}@gather.test`,
        },
      })
      .expect(201);
    regId = r1.body.confirmation.registrationId;

    await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        quantity: 1,
        idempotencyKey: `p9-reg-2-${suffix}`,
        responses: {
          [nameId]: 'Sofia Alvarez',
          [emailId]: `sofia-${suffix}@gather.test`,
        },
      })
      .expect(201);
  });

  afterAll(async () => {
    await prisma.emailOutbox.deleteMany({
      where: {
        toEmail: {
          in: [emailA, emailB, `formula-${suffix}@gather.test`, `sofia-${suffix}@gather.test`],
        },
      },
    });
    await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await prisma.organization.deleteMany({ where: { slug: { contains: suffix } } });
    await app.close();
  });

  it('escapes spreadsheet formula injection in CSV cells', () => {
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
    expect(escapeCsvCell('+cmd')).toBe("'+cmd");
    expect(escapeCsvCell('-10')).toBe("'-10");
    expect(escapeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(escapeCsvCell('Normal, Name')).toBe('"Normal, Name"');
  });

  it('lists, searches, sorts, and returns participant details with tenant isolation', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/participants?search=Sofia&sortBy=participantName&sortOrder=asc')
      .set('Cookie', cookiesA)
      .expect(200);
    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.items[0].participantName).toBe('Sofia Alvarez');

    const detailRes = await request(app.getHttpServer())
      .get(`/api/v1/participants/${regId}`)
      .set('Cookie', cookiesA)
      .expect(200);
    expect(detailRes.body.participant.responses.length).toBeGreaterThanOrEqual(2);

    // Cross-tenant isolation
    await request(app.getHttpServer())
      .get(`/api/v1/participants/${regId}`)
      .set('Cookie', cookiesB)
      .expect(404);

    const orgBList = await request(app.getHttpServer())
      .get('/api/v1/participants')
      .set('Cookie', cookiesB)
      .expect(200);
    expect(orgBList.body.items).toHaveLength(0);
  });

  it('exports CSV safely and returns accurate PostgreSQL analytics', async () => {
    const csvRes = await request(app.getHttpServer())
      .get('/api/v1/participants/export')
      .set('Cookie', cookiesA)
      .expect(200);
    expect(csvRes.text).toContain("'=cmd|");
    expect(csvRes.text).toContain('Sofia Alvarez');

    const analyticsRes = await request(app.getHttpServer())
      .get(`/api/v1/analytics?eventId=${eventId}&granularity=day`)
      .set('Cookie', cookiesA)
      .expect(200);

    const a = analyticsRes.body.analytics;
    expect(a.totalRegistrations).toBe(2);
    expect(a.confirmedRegistrations).toBe(2);
    expect(a.totalTicketsAllocated).toBe(3);
    expect(a.remainingCapacity).toBe(47);
    expect(a.ticketDistribution).toHaveLength(1);
    expect(a.registrationsOverTime.length).toBeGreaterThanOrEqual(1);
  });
});
