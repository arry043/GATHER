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

describe('Phase 02 — Authentication & Organizations (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const uniqueSuffix = Date.now().toString(36);
  const ownerAEmail = `owner-a-${uniqueSuffix}@gather.test`;
  const ownerBEmail = `owner-b-${uniqueSuffix}@gather.test`;
  const memberAEmail = `member-a-${uniqueSuffix}@gather.test`;
  const password = 'StrongPassword123!';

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
      where: { toEmail: { in: [ownerAEmail, ownerBEmail, memberAEmail] } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [ownerAEmail, ownerBEmail, memberAEmail] } },
    });
    await prisma.organization.deleteMany({
      where: { slug: { contains: uniqueSuffix } },
    });
    await app.close();
  });

  it('registers an organization and sets HTTP-only session + CSRF cookies', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Elena Vance',
        email: ownerAEmail,
        password,
        organizationName: `Tech Summit ${uniqueSuffix}`,
      })
      .expect(201);

    expect(res.body.user.email).toBe(ownerAEmail);
    expect(res.body.user.emailVerified).toBe(false);
    expect(res.body.user.memberships).toHaveLength(1);
    expect(res.body.user.memberships[0].role).toBe('ORGANIZATION_OWNER');

    const cookies = res.headers['set-cookie'];
    const sessionCookie = extractCookie(cookies, 'gather_session');
    const csrfCookie = extractCookie(cookies, 'gather_csrf');
    expect(sessionCookie.length).toBeGreaterThan(20);
    expect(csrfCookie.length).toBeGreaterThan(20);
  });

  it('prevents duplicate email registration', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Duplicate User',
        email: ownerAEmail,
        password,
        organizationName: `Dup Org ${uniqueSuffix}`,
      })
      .expect(409);
  });

  it('rejects unauthenticated requests to /auth/me and /organizations/me', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer()).get('/api/v1/organizations/me').expect(401);
  });

  it('verifies email with single-use token and rejects token reuse', async () => {
    const outbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { toEmail: ownerAEmail, template: 'VERIFY_EMAIL' },
      orderBy: { createdAt: 'desc' },
    });
    const payload = outbox.payload as { verifyUrl: string };
    const token = new URL(payload.verifyUrl).searchParams.get('token')!;
    expect(token).toBeTruthy();

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(200);

    // Reuse must fail
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(400);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: ownerAEmail } });
    expect(user.emailVerified).toBe(true);
  });

  it('enforces CSRF on state-changing requests and allows valid login/logout/profile updates', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerAEmail, password })
      .expect(200);

    expect(loginRes.body.user.emailVerified).toBe(true);
    const cookies = loginRes.headers['set-cookie'];
    const session = extractCookie(cookies, 'gather_session');
    const csrf = extractCookie(cookies, 'gather_csrf');
    const cookieHeader = `gather_session=${session}; gather_csrf=${csrf}`;

    // Missing CSRF header must fail with 403
    await request(app.getHttpServer())
      .patch('/api/v1/organizations/me')
      .set('Cookie', cookieHeader)
      .send({ description: 'Should fail without CSRF' })
      .expect(403);

    // With CSRF header must succeed
    const patchRes = await request(app.getHttpServer())
      .patch('/api/v1/organizations/me')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrf)
      .send({ description: 'Updated editorial org description' })
      .expect(200);

    expect(patchRes.body.organization.description).toBe('Updated editorial org description');

    // Logout revokes session
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrf)
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', cookieHeader)
      .expect(401);
  });

  it('resets password and revokes existing sessions', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerAEmail, password })
      .expect(200);
    const oldSession = extractCookie(loginRes.headers['set-cookie'], 'gather_session');
    const oldCsrf = extractCookie(loginRes.headers['set-cookie'], 'gather_csrf');

    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: ownerAEmail })
      .expect(200);

    const outbox = await prisma.emailOutbox.findFirstOrThrow({
      where: { toEmail: ownerAEmail, template: 'PASSWORD_RESET' },
      orderBy: { createdAt: 'desc' },
    });
    const resetUrl = (outbox.payload as { resetUrl: string }).resetUrl;
    const token = new URL(resetUrl).searchParams.get('token')!;
    const newPassword = 'UpdatedPassword456!';

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token, password: newPassword })
      .expect(200);

    // Old session must be revoked
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', `gather_session=${oldSession}; gather_csrf=${oldCsrf}`)
      .expect(401);

    // Old password rejected, new password accepted
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerAEmail, password })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerAEmail, password: newPassword })
      .expect(200);
  });

  it('rejects expired sessions', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerAEmail, password: 'UpdatedPassword456!' })
      .expect(200);
    const session = extractCookie(loginRes.headers['set-cookie'], 'gather_session');
    const csrf = extractCookie(loginRes.headers['set-cookie'], 'gather_csrf');

    const user = await prisma.user.findUniqueOrThrow({ where: { email: ownerAEmail } });
    await prisma.session.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Cookie', `gather_session=${session}; gather_csrf=${csrf}`)
      .expect(401);
  });

  it('prevents cross-tenant switching and enforces ORGANIZATION_MEMBER vs ORGANIZATION_OWNER RBAC', async () => {
    // Register Org B
    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Owner B',
        email: ownerBEmail,
        password,
        organizationName: `Org B ${uniqueSuffix}`,
      })
      .expect(201);
    const orgBId = regB.body.user.activeOrganizationId as string;

    // Login as Owner A
    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ownerAEmail, password: 'UpdatedPassword456!' })
      .expect(200);
    const sessionA = extractCookie(loginA.headers['set-cookie'], 'gather_session');
    const csrfA = extractCookie(loginA.headers['set-cookie'], 'gather_csrf');
    const orgAId = loginA.body.user.activeOrganizationId as string;

    // Owner A cannot switch to Org B
    await request(app.getHttpServer())
      .post('/api/v1/auth/switch-organization')
      .set('Cookie', `gather_session=${sessionA}; gather_csrf=${csrfA}`)
      .set('x-csrf-token', csrfA)
      .send({ organizationId: orgBId })
      .expect(403);

    // Create Member in Org A
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Member A',
        email: memberAEmail,
        password,
        organizationName: `Member Temp Org ${uniqueSuffix}`,
      })
      .expect(201);

    const memberUser = await prisma.user.findUniqueOrThrow({ where: { email: memberAEmail } });
    await prisma.organizationMember.create({
      data: {
        organizationId: orgAId,
        userId: memberUser.id,
        role: 'ORGANIZATION_MEMBER',
      },
    });

    const loginMember = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: memberAEmail, password })
      .expect(200);
    const sessionM = extractCookie(loginMember.headers['set-cookie'], 'gather_session');
    const csrfM = extractCookie(loginMember.headers['set-cookie'], 'gather_csrf');
    const memberCookies = `gather_session=${sessionM}; gather_csrf=${csrfM}`;

    // Switch member to Org A (where they are ORGANIZATION_MEMBER)
    await request(app.getHttpServer())
      .post('/api/v1/auth/switch-organization')
      .set('Cookie', memberCookies)
      .set('x-csrf-token', csrfM)
      .send({ organizationId: orgAId })
      .expect(200);

    // Member can read Org A
    await request(app.getHttpServer())
      .get('/api/v1/organizations/me')
      .set('Cookie', memberCookies)
      .expect(200);

    // Member cannot mutate Org A profile (requires ORGANIZATION_OWNER)
    await request(app.getHttpServer())
      .patch('/api/v1/organizations/me')
      .set('Cookie', memberCookies)
      .set('x-csrf-token', csrfM)
      .send({ name: 'Hijacked Name' })
      .expect(403);
  });
});
