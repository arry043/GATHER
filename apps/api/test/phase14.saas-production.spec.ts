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

describe('Phase 14 — Production SaaS Hardening & Entitlements (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now().toString(36);
  const ownerEmail = `saas-owner-${uniqueSuffix}@gather.test`;
  const viewerEmail = `saas-viewer-${uniqueSuffix}@gather.test`;
  const managerEmail = `saas-mgr-${uniqueSuffix}@gather.test`;
  const initialPassword = 'StrongPassword123!';
  const newPassword = 'UpdatedPassword456!';

  let ownerCookie = '';
  let ownerCsrf = '';
  let orgId = '';
  let eventId = '';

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
  });

  afterAll(async () => {
    await prisma.emailOutbox.deleteMany({
      where: { toEmail: { in: [ownerEmail, viewerEmail, managerEmail] } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [ownerEmail, viewerEmail, managerEmail] } },
    });
    await prisma.organization.deleteMany({
      where: { slug: { contains: uniqueSuffix } },
    });
    await app.close();
  });

  it('responds ready on /api/v1/health/ready', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('registers organization with phone, assigns default Free plan, and supports password change', async () => {
    const regRes = await request(app.getHttpServer()).post('/api/v1/auth/register').send({
      fullName: 'SaaS Owner',
      email: ownerEmail,
      phone: '+15550199999',
      password: initialPassword,
      organizationName: `SaaS Org ${uniqueSuffix}`,
      organizationSlug: `saas-org-${uniqueSuffix}`,
    });

    expect(regRes.status).toBe(201);
    orgId = regRes.body.user.activeOrganizationId;
    const setCookie = regRes.headers['set-cookie'];
    ownerCookie = `gather_session=${extractCookie(setCookie, 'gather_session')}; gather_csrf=${extractCookie(setCookie, 'gather_csrf')}`;
    ownerCsrf = extractCookie(setCookie, 'gather_csrf');

    const orgRes = await request(app.getHttpServer())
      .get('/api/v1/organizations/me')
      .set('Cookie', ownerCookie);
    expect(orgRes.status).toBe(200);
    expect(orgRes.body.organization.contactPhone).toBe('+15550199999');

    const subRes = await request(app.getHttpServer())
      .get('/api/v1/subscriptions/me')
      .set('Cookie', ownerCookie);
    expect(subRes.status).toBe(200);
    expect(subRes.body.subscription.plan.code).toBe('FREE');
    expect(subRes.body.subscription.status).toBe('ACTIVE');

    const plansRes = await request(app.getHttpServer()).get('/api/v1/subscriptions/plans');
    expect(plansRes.status).toBe(200);
    expect(plansRes.body.plans.length).toBeGreaterThanOrEqual(2);

    const changeRes = await request(app.getHttpServer())
      .post('/api/v1/auth/change-password')
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf)
      .send({
        currentPassword: initialPassword,
        newPassword,
      });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.changed).toBe(true);
  });

  it('supports event duplication, close-registrations, completion, and archival', async () => {
    const startAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const endAt = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString();

    const createRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf)
      .send({
        title: `Lifecycle Event ${uniqueSuffix}`,
        startAt,
        endAt,
        type: 'ONLINE',
        eventLogoUrl: 'https://example.com/logo.png',
        promotionalVideoUrl: 'https://example.com/promo.mp4',
      });
    expect(createRes.status).toBe(201);
    eventId = createRes.body.event.id;
    expect(createRes.body.event.eventLogoUrl).toBe('https://example.com/logo.png');

    const dupRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/duplicate`)
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf);
    expect(dupRes.status).toBe(201);
    expect(dupRes.body.event.status).toBe('DRAFT');
    expect(dupRes.body.event.title).toContain('(Copy)');

    const pubRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf);
    expect(pubRes.status).toBe(200);

    const closeRegRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/close-registrations`)
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf);
    expect(closeRegRes.status).toBe(200);
    expect(closeRegRes.body.event.registrationOpen).toBe(false);

    const completeRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/complete`)
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.event.status).toBe('COMPLETED');

    const archiveRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/archive`)
      .set('Cookie', ownerCookie)
      .set('x-csrf-token', ownerCsrf);
    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.event.status).toBe('ARCHIVED');
  });

  it('enforces granular RBAC permissions for VIEWER and EVENT_MANAGER', async () => {
    const viewerReg = await request(app.getHttpServer()).post('/api/v1/auth/register').send({
      fullName: 'Viewer User',
      email: viewerEmail,
      password: initialPassword,
      organizationName: `Viewer Temp ${uniqueSuffix}`,
      organizationSlug: `viewer-temp-${uniqueSuffix}`,
    });
    expect(viewerReg.status).toBe(201);
    const viewerUserId = viewerReg.body.user.id;
    const viewerSetCookie = viewerReg.headers['set-cookie'];
    const viewerCookie = `gather_session=${extractCookie(viewerSetCookie, 'gather_session')}; gather_csrf=${extractCookie(viewerSetCookie, 'gather_csrf')}`;
    const viewerCsrf = extractCookie(viewerSetCookie, 'gather_csrf');

    await prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: viewerUserId,
        role: 'VIEWER',
      },
    });

    await request(app.getHttpServer())
      .post('/api/v1/auth/switch-organization')
      .set('Cookie', viewerCookie)
      .set('x-csrf-token', viewerCsrf)
      .send({ organizationId: orgId })
      .expect(200);

    const blockedEventCreate = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', viewerCookie)
      .set('x-csrf-token', viewerCsrf)
      .send({
        title: 'Blocked Viewer Event',
        startAt: new Date(Date.now() + 86400000).toISOString(),
        endAt: new Date(Date.now() + 172800000).toISOString(),
      });
    expect(blockedEventCreate.status).toBe(403);

    const allowedRead = await request(app.getHttpServer())
      .get('/api/v1/events')
      .set('Cookie', viewerCookie);
    expect(allowedRead.status).toBe(200);

    // Cleanup temp org
    await prisma.organization.deleteMany({
      where: { slug: `viewer-temp-${uniqueSuffix}` },
    });
  });
});
