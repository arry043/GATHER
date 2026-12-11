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

// Minimal valid 1x1 PNG binary
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

describe('Phase 03 — Event Management (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const emailA = `events-a-${suffix}@gather.test`;
  const emailB = `events-b-${suffix}@gather.test`;
  const password = 'EventPassword123!';

  let cookiesA = '';
  let csrfA = '';
  let cookiesB = '';
  let csrfB = '';
  let createdEventId = '';
  let createdEventSlug = '';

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
        fullName: 'Org A Owner',
        email: emailA,
        password,
        organizationName: `Events Org A ${suffix}`,
      })
      .expect(201);
    const sA = extractCookie(regA.headers['set-cookie'], 'gather_session');
    csrfA = extractCookie(regA.headers['set-cookie'], 'gather_csrf');
    cookiesA = `gather_session=${sA}; gather_csrf=${csrfA}`;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Org B Owner',
        email: emailB,
        password,
        organizationName: `Events Org B ${suffix}`,
      })
      .expect(201);
    const sB = extractCookie(regB.headers['set-cookie'], 'gather_session');
    csrfB = extractCookie(regB.headers['set-cookie'], 'gather_csrf');
    cookiesB = `gather_session=${sB}; gather_csrf=${csrfB}`;
  });

  afterAll(async () => {
    await prisma.emailOutbox.deleteMany({ where: { toEmail: { in: [emailA, emailB] } } });
    await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await prisma.organization.deleteMany({ where: { slug: { contains: suffix } } });
    await app.close();
  });

  it('rejects event creation when endAt <= startAt', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        title: 'Invalid Date Summit',
        type: 'OFFLINE',
        startAt: '2027-10-15T10:00:00.000Z',
        endAt: '2027-10-14T10:00:00.000Z',
        timezone: 'America/Los_Angeles',
      })
      .expect(400);
  });

  it('creates a DRAFT event and keeps it hidden from public endpoints', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        title: `Tech Summit ${suffix}`,
        shortDescription: 'Editorial conference on distributed systems',
        type: 'HYBRID',
        category: 'Technology',
        venueName: 'Moscone West',
        venueCity: 'San Francisco',
        onlinePlatform: 'Zoom',
        onlineUrl: 'https://zoom.us/j/123456',
        startAt: '2027-10-14T09:00:00.000Z',
        endAt: '2027-10-16T17:00:00.000Z',
        timezone: 'America/Los_Angeles',
      })
      .expect(201);

    createdEventId = res.body.event.id;
    createdEventSlug = res.body.event.slug;
    expect(res.body.event.status).toBe('DRAFT');

    // Draft must not be exposed publicly
    await request(app.getHttpServer()).get(`/api/v1/public/events/${createdEventSlug}`).expect(404);
  });

  it('lists, searches, and filters organization events', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/events?status=DRAFT&type=HYBRID&search=Tech')
      .set('Cookie', cookiesA)
      .expect(200);

    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
    expect(res.body.items[0].id).toBe(createdEventId);
  });

  it('prevents cross-tenant access to events', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/events/${createdEventId}`)
      .set('Cookie', cookiesB)
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/events/${createdEventId}`)
      .set('Cookie', cookiesB)
      .set('x-csrf-token', csrfB)
      .send({ title: 'Cross-tenant edit' })
      .expect(404);

    await request(app.getHttpServer())
      .post(`/api/v1/events/${createdEventId}/publish`)
      .set('Cookie', cookiesB)
      .set('x-csrf-token', csrfB)
      .expect(404);
  });

  it('validates media uploads and rejects spoofed non-image files', async () => {
    // Spoofed executable pretending to be image/png
    await request(app.getHttpServer())
      .post(`/api/v1/events/${createdEventId}/cover`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .attach('file', Buffer.from('#!/bin/sh\necho pwned'), {
        filename: 'evil.png',
        contentType: 'image/png',
      })
      .expect(400);

    // Valid PNG upload succeeds
    const uploadRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${createdEventId}/cover`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .attach('file', VALID_PNG_BUFFER, {
        filename: 'cover.png',
        contentType: 'image/png',
      })
      .expect(201);

    expect(uploadRes.body.event.coverImageUrl).toBeTruthy();
  });

  it('publishes event, exposes it publicly, and hides it after cancellation', async () => {
    const pubRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${createdEventId}/publish`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(200);
    expect(pubRes.body.event.status).toBe('PUBLISHED');

    const publicRes = await request(app.getHttpServer())
      .get(`/api/v1/public/events/${createdEventSlug}`)
      .expect(200);
    expect(publicRes.body.event.id).toBe(createdEventId);

    // Cancel event
    const cancelRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${createdEventId}/cancel`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ reason: 'Venue rescheduled' })
      .expect(200);
    expect(cancelRes.body.event.status).toBe('CANCELLED');

    // Cancelled event must not be exposed publicly
    await request(app.getHttpServer()).get(`/api/v1/public/events/${createdEventSlug}`).expect(404);

    // Cancelled event cannot be re-published
    await request(app.getHttpServer())
      .post(`/api/v1/events/${createdEventId}/publish`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(400);
  });
});
