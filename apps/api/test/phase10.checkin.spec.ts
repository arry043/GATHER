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

describe('Phase 10 — Digital Tickets, PDF & Atomic QR Check-in (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const ownerEmail = `chk-owner-${suffix}@gather.test`;
  const password = 'CheckInPassword123!';

  let cookies = '';
  let csrf = '';
  let eventAId = '';
  let eventBId = '';
  let eventASlug = '';
  let ticketRef = '';
  let ticketToken = '';
  let qrPayload = '';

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
        fullName: 'Check-in Staff',
        email: ownerEmail,
        password,
        organizationName: `Check-in Org ${suffix}`,
      })
      .expect(201);
    csrf = extractCookie(regOrg.headers['set-cookie'], 'gather_csrf');
    cookies = `gather_session=${extractCookie(regOrg.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrf}`;

    const evtA = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({
        title: `Event A ${suffix}`,
        type: 'OFFLINE',
        venueName: 'Hall A',
        startAt: '2027-11-25T09:00:00.000Z',
        endAt: '2027-11-25T17:00:00.000Z',
        timezone: 'UTC',
      })
      .expect(201);
    eventAId = evtA.body.event.id;
    eventASlug = evtA.body.event.slug;

    const evtB = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({
        title: `Event B ${suffix}`,
        type: 'OFFLINE',
        startAt: '2027-11-26T09:00:00.000Z',
        endAt: '2027-11-26T17:00:00.000Z',
        timezone: 'UTC',
      })
      .expect(201);
    eventBId = evtB.body.event.id;

    const formRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventAId}/form`)
      .set('Cookie', cookies)
      .expect(200);
    const fields = formRes.body.form.fields as RegistrationFieldDto[];
    const nameId = fields.find((f) => f.type === 'SHORT_TEXT')!.id;
    const emailId = fields.find((f) => f.type === 'EMAIL')!.id;

    const tktRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventAId}/tickets`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({ name: 'General Pass', quantityTotal: 20 })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventAId}/publish`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .expect(200);

    const regRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventASlug}/register`)
      .send({
        ticketCategoryId: tktRes.body.tickets[0].id,
        quantity: 1,
        idempotencyKey: `chk-reg-${suffix}`,
        responses: {
          [nameId]: 'Maya Lin',
          [emailId]: `maya-${suffix}@gather.test`,
        },
      })
      .expect(201);

    ticketRef = regRes.body.confirmation.ticketReference;
    ticketToken = regRes.body.confirmation.ticketAccessToken;
  });

  afterAll(async () => {
    await prisma.emailOutbox.deleteMany({
      where: { toEmail: { in: [ownerEmail, `maya-${suffix}@gather.test`] } },
    });
    await prisma.user.deleteMany({ where: { email: ownerEmail } });
    await prisma.organization.deleteMany({ where: { slug: { contains: suffix } } });
    await app.close();
  });

  it('enforces token-authenticated ticket access and generates valid PDF with QR', async () => {
    // Missing or invalid token rejected
    await request(app.getHttpServer()).get(`/api/v1/public/tickets/${ticketRef}`).expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/public/tickets/${ticketRef}?token=wrong-token`)
      .expect(403);

    const res = await request(app.getHttpServer())
      .get(`/api/v1/public/tickets/${ticketRef}?token=${encodeURIComponent(ticketToken)}`)
      .expect(200);

    expect(res.body.ticket.ticketReference).toBe(ticketRef);
    expect(res.body.ticket.qrDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(res.body.ticket.qrPayload).toMatch(/^GTH1\./);
    qrPayload = res.body.ticket.qrPayload;

    const pdfRes = await request(app.getHttpServer())
      .get(`/api/v1/public/tickets/${ticketRef}/pdf?token=${encodeURIComponent(ticketToken)}`)
      .expect(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(Buffer.from(pdfRes.body).subarray(0, 4).toString('ascii')).toBe('%PDF');
  });

  it('detects event mismatch and invalid codes', async () => {
    const mismatch = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventBId}/check-in/verify`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({ code: qrPayload })
      .expect(200);
    expect(mismatch.body.outcome).toBe('EVENT_MISMATCH');

    const invalid = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventAId}/check-in/verify`)
      .set('Cookie', cookies)
      .set('x-csrf-token', csrf)
      .send({ code: 'GTH1.TKT-NONEXISTENT.0000' })
      .expect(200);
    expect(invalid.body.outcome).toBe('INVALID');
  });

  it('prevents concurrent duplicate check-in and records attendance stats', async () => {
    const attempts = Array.from({ length: 5 }, () =>
      request(app.getHttpServer())
        .post(`/api/v1/events/${eventAId}/check-in`)
        .set('Cookie', cookies)
        .set('x-csrf-token', csrf)
        .send({ code: qrPayload, method: 'QR_SCAN' }),
    );

    const results = await Promise.all(attempts);
    const checkedIn = results.filter((r) => r.body.outcome === 'CHECKED_IN');
    const duplicates = results.filter((r) => r.body.outcome === 'ALREADY_CHECKED_IN');

    expect(checkedIn).toHaveLength(1);
    expect(duplicates).toHaveLength(4);

    const statsRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventAId}/check-in/stats`)
      .set('Cookie', cookies)
      .expect(200);

    expect(statsRes.body.stats.totalEligible).toBe(1);
    expect(statsRes.body.stats.checkedInCount).toBe(1);
    expect(statsRes.body.stats.pendingCount).toBe(0);
    expect(statsRes.body.stats.attendanceRatePercent).toBe(100);
    expect(statsRes.body.stats.recentCheckIns).toHaveLength(1);
  });
});
