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

describe('Phase 11 & 12 — Platform Admin, Team, Waitlist, Cancellation & Security (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const adminEmail = `p11-admin-${suffix}@gather.test`;
  const ownerEmail = `p11-owner-${suffix}@gather.test`;
  const inviteeEmail = `p11-invitee-${suffix}@gather.test`;
  const password = 'AdminPassword123!';

  let adminCookies = '';
  let adminCsrf = '';
  let ownerCookies = '';
  let ownerCsrf = '';
  let orgId = '';
  let eventId = '';
  let eventSlug = '';
  let ticketId = '';
  let registrationId = '';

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

    // Register admin user & elevate to PLATFORM_ADMIN in DB
    const regAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Platform Admin',
        email: adminEmail,
        password,
        organizationName: `Admin Home ${suffix}`,
      })
      .expect(201);
    await prisma.user.update({
      where: { email: adminEmail },
      data: { isPlatformAdmin: true },
    });
    adminCsrf = extractCookie(regAdmin.headers['set-cookie'], 'gather_csrf');
    adminCookies = `gather_session=${extractCookie(regAdmin.headers['set-cookie'], 'gather_session')}; gather_csrf=${adminCsrf}`;

    // Register tenant owner
    const regOwner = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Tenant Owner',
        email: ownerEmail,
        password,
        organizationName: `Tenant Org ${suffix}`,
      })
      .expect(201);
    ownerCsrf = extractCookie(regOwner.headers['set-cookie'], 'gather_csrf');
    ownerCookies = `gather_session=${extractCookie(regOwner.headers['set-cookie'], 'gather_session')}; gather_csrf=${ownerCsrf}`;
    orgId = regOwner.body.user.activeOrganizationId;

    // Create & publish event
    const evtRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({
        title: `Moderation & Waitlist Summit ${suffix}`,
        type: 'OFFLINE',
        startAt: '2027-12-01T09:00:00.000Z',
        endAt: '2027-12-01T17:00:00.000Z',
        timezone: 'UTC',
      })
      .expect(201);
    eventId = evtRes.body.event.id;
    eventSlug = evtRes.body.event.slug;

    const formRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', ownerCookies)
      .expect(200);
    const fields = formRes.body.form.fields as RegistrationFieldDto[];
    const nameId = fields.find((f) => f.type === 'SHORT_TEXT')!.id;
    const emailId = fields.find((f) => f.type === 'EMAIL')!.id;

    const tktRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/tickets`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({ name: 'General Pass', quantityTotal: 5 })
      .expect(201);
    ticketId = tktRes.body.tickets[0].id;

    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .expect(200);

    const regRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/register`)
      .send({
        ticketCategoryId: ticketId,
        quantity: 1,
        idempotencyKey: `p12-cancel-${suffix}`,
        responses: {
          [nameId]: 'Cancelable User',
          [emailId]: `cancel-${suffix}@gather.test`,
        },
      })
      .expect(201);
    registrationId = regRes.body.confirmation.registrationId;
  });

  afterAll(async () => {
    await prisma.adminActivityLog.deleteMany({ where: { actorEmail: adminEmail } });
    await prisma.emailOutbox.deleteMany({
      where: {
        toEmail: {
          in: [
            adminEmail,
            ownerEmail,
            inviteeEmail,
            `cancel-${suffix}@gather.test`,
            `wait-${suffix}@gather.test`,
          ],
        },
      },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, ownerEmail, inviteeEmail] } },
    });
    await prisma.organization.deleteMany({ where: { slug: { contains: suffix } } });
    await app.close();
  });

  it('blocks non-admin users from /admin/* and allows PLATFORM_ADMIN', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard')
      .set('Cookie', ownerCookies)
      .expect(403);

    const dashRes = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard')
      .set('Cookie', adminCookies)
      .expect(200);
    expect(dashRes.body.dashboard.totalOrganizations).toBeGreaterThanOrEqual(2);
  });

  it('deactivates and reactivates organizations while preserving data', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/organizations/${orgId}/status`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', adminCsrf)
      .send({ isActive: false })
      .expect(200);

    // Deactivated org user cannot access org resources
    await request(app.getHttpServer())
      .get('/api/v1/organizations/me')
      .set('Cookie', ownerCookies)
      .expect(403);

    // Reactivate
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/organizations/${orgId}/status`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', adminCsrf)
      .send({ isActive: true })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/organizations/me')
      .set('Cookie', ownerCookies)
      .expect(200);
  });

  it('preserves section content when switching landing page templates', async () => {
    const lpRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/landing-page`)
      .set('Cookie', ownerCookies)
      .expect(200);
    const heroId = lpRes.body.landingPage.sections[0].id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/landing-page/sections/${heroId}`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({ content: { heading: 'Preserved Custom Hero Headline' } })
      .expect(200);

    const switched = await request(app.getHttpServer())
      .put(`/api/v1/events/${eventId}/landing-page`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({ template: 'CONFERENCE', applyTemplatePreset: true })
      .expect(200);

    expect(switched.body.landingPage.sections[0].content.heading).toBe(
      'Preserved Custom Hero Headline',
    );
  });

  it('cancels registration atomically and restores ticket & event capacity', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/registrations/${registrationId}/cancel`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({ reason: 'Attendee requested cancellation' })
      .expect(200);

    // Double cancellation must fail
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/registrations/${registrationId}/cancel`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({})
      .expect(400);

    const tkt = await prisma.ticketCategory.findUniqueOrThrow({ where: { id: ticketId } });
    expect(tkt.quantityRegistered).toBe(0);
    const evt = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
    expect(evt.registeredCount).toBe(0);
  });

  it('supports waitlist enrollment, duplicate prevention, and promotion', async () => {
    const waitRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/waitlist`)
      .send({
        fullName: 'Waitlist User',
        email: `wait-${suffix}@gather.test`,
        ticketCategoryId: ticketId,
      })
      .expect(201);

    // Duplicate enrollment rejected
    await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/waitlist`)
      .send({
        fullName: 'Waitlist User',
        email: `wait-${suffix}@gather.test`,
      })
      .expect(409);

    const promoRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/waitlist/${waitRes.body.entry.id}/promote`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .expect(200);
    expect(promoRes.body.entry.status).toBe('PROMOTED');
  });

  it('supports team invitations and protects the last organization owner', async () => {
    const membersRes = await request(app.getHttpServer())
      .get('/api/v1/organizations/me/members')
      .set('Cookie', ownerCookies)
      .expect(200);
    const ownerMemberId = membersRes.body.members[0].id as string;

    // Last owner cannot be removed
    await request(app.getHttpServer())
      .delete(`/api/v1/organizations/me/members/${ownerMemberId}`)
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .expect(400);

    // Invite member
    await request(app.getHttpServer())
      .post('/api/v1/organizations/me/invitations')
      .set('Cookie', ownerCookies)
      .set('x-csrf-token', ownerCsrf)
      .send({ email: inviteeEmail, role: 'ORGANIZATION_MEMBER' })
      .expect(201);

    const outbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { toEmail: inviteeEmail },
      orderBy: { createdAt: 'desc' },
    });
    const inviteUrl = (outbox.payload as { inviteUrl: string }).inviteUrl;
    const token = new URL(inviteUrl).searchParams.get('invite')!;

    // Register invitee and accept invitation
    const regInvitee = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Invitee User',
        email: inviteeEmail,
        password,
        organizationName: `Invitee Temp ${suffix}`,
      })
      .expect(201);
    const invCsrf = extractCookie(regInvitee.headers['set-cookie'], 'gather_csrf');
    const invCookies = `gather_session=${extractCookie(regInvitee.headers['set-cookie'], 'gather_session')}; gather_csrf=${invCsrf}`;

    await request(app.getHttpServer())
      .post('/api/v1/organizations/accept-invitation')
      .set('Cookie', invCookies)
      .set('x-csrf-token', invCsrf)
      .send({ token })
      .expect(200);
  });

  it('handles public event reports, moderation takedown, and admin activity logs', async () => {
    const repRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/report`)
      .send({
        reporterEmail: 'visitor@example.org',
        reason: 'MISLEADING',
        details: 'Testing report workflow for moderation queue.',
      })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/reports/${repRes.body.report.id}`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'RESOLVED', adminNotes: 'Reviewed and resolved' })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/events/${eventId}/moderate`)
      .set('Cookie', adminCookies)
      .set('x-csrf-token', adminCsrf)
      .send({ action: 'TAKE_DOWN', reason: 'Policy violation' })
      .expect(200);

    const actRes = await request(app.getHttpServer())
      .get('/api/v1/admin/activity')
      .set('Cookie', adminCookies)
      .expect(200);
    expect(actRes.body.items.length).toBeGreaterThanOrEqual(4);
  });
});
