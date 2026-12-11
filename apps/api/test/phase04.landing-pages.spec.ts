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

describe('Phase 04 — Landing Page Builder (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const emailA = `lp-a-${suffix}@gather.test`;
  const emailB = `lp-b-${suffix}@gather.test`;
  const password = 'BuilderPassword123!';

  let cookiesA = '';
  let csrfA = '';
  let cookiesB = '';
  let csrfB = '';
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
        fullName: 'LP Owner A',
        email: emailA,
        password,
        organizationName: `LP Org A ${suffix}`,
      })
      .expect(201);
    csrfA = extractCookie(regA.headers['set-cookie'], 'gather_csrf');
    cookiesA = `gather_session=${extractCookie(regA.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrfA}`;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'LP Owner B',
        email: emailB,
        password,
        organizationName: `LP Org B ${suffix}`,
      })
      .expect(201);
    csrfB = extractCookie(regB.headers['set-cookie'], 'gather_csrf');
    cookiesB = `gather_session=${extractCookie(regB.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrfB}`;

    const evtRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        title: `Design Summit ${suffix}`,
        shortDescription: 'Editorial conference',
        type: 'OFFLINE',
        venueName: 'Moscone West',
        venueCity: 'San Francisco',
        startAt: '2027-10-14T09:00:00.000Z',
        endAt: '2027-10-16T17:00:00.000Z',
        timezone: 'America/Los_Angeles',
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

  it('auto-initializes EDITORIAL landing page and allows switching to CONFERENCE template', async () => {
    const getRes = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/landing-page`)
      .set('Cookie', cookiesA)
      .expect(200);

    expect(getRes.body.landingPage.template).toBe('EDITORIAL');
    expect(getRes.body.landingPage.sections.length).toBeGreaterThan(3);

    const switchRes = await request(app.getHttpServer())
      .put(`/api/v1/events/${eventId}/landing-page`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ template: 'CONFERENCE', applyTemplatePreset: true })
      .expect(200);

    expect(switchRes.body.landingPage.template).toBe('CONFERENCE');
    expect(
      switchRes.body.landingPage.sections.some((s: { type: string }) => s.type === 'SPONSORS'),
    ).toBe(true);
  });

  it('adds, edits, duplicates, reorders, and deletes sections with validation', async () => {
    // Invalid section type rejected
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/landing-page/sections`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ type: 'ARBITRARY_SCRIPT_BLOCK' })
      .expect(400);

    // Add FAQ section
    const addRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/landing-page/sections`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        type: 'FAQ',
        content: { heading: 'Custom FAQ Heading' },
      })
      .expect(201);

    const sections = addRes.body.landingPage.sections as Array<{
      id: string;
      type: string;
      order: number;
    }>;
    const added = sections[sections.length - 1]!;
    expect(added.type).toBe('FAQ');

    // Edit section content & appearance
    const editRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/landing-page/sections/${added.id}`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        visible: false,
        content: { heading: 'Updated FAQ Heading' },
        appearance: {
          background: 'peach',
          alignment: 'center',
          spacing: 'spacious',
          buttonStyle: 'primary',
          layoutVariant: 'default',
        },
      })
      .expect(200);

    const edited = (
      editRes.body.landingPage.sections as Array<{
        id: string;
        visible: boolean;
        content: { heading: string };
      }>
    ).find((s) => s.id === added.id)!;
    expect(edited.visible).toBe(false);
    expect(edited.content.heading).toBe('Updated FAQ Heading');

    // Duplicate section
    const dupRes = await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/landing-page/sections/${added.id}/duplicate`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(201);
    expect(dupRes.body.landingPage.sections.length).toBe(sections.length + 1);

    // Delete duplicated section
    const dupId = dupRes.body.landingPage.sections.find(
      (s: { id: string; type: string }) => s.type === 'FAQ' && s.id !== added.id,
    ).id as string;
    const delRes = await request(app.getHttpServer())
      .delete(`/api/v1/events/${eventId}/landing-page/sections/${dupId}`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(200);
    expect(delRes.body.landingPage.sections.length).toBe(sections.length);

    // Reorder sections (move last to first)
    const currentIds = (delRes.body.landingPage.sections as Array<{ id: string }>).map((s) => s.id);
    const reversed = [...currentIds].reverse();
    const reorderRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/landing-page/sections/reorder`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ sectionIds: reversed })
      .expect(200);

    expect(reorderRes.body.landingPage.sections[0].id).toBe(reversed[0]);
  });

  it('enforces tenant isolation on landing page endpoints', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/landing-page`)
      .set('Cookie', cookiesB)
      .expect(404);

    await request(app.getHttpServer())
      .put(`/api/v1/events/${eventId}/landing-page`)
      .set('Cookie', cookiesB)
      .set('x-csrf-token', csrfB)
      .send({ template: 'CREATIVE' })
      .expect(404);
  });

  it('renders only visible sections publicly when event is PUBLISHED', async () => {
    // Draft event is not publicly accessible
    await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}/landing-page`)
      .expect(404);

    // Publish event
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(200);

    const publicRes = await request(app.getHttpServer())
      .get(`/api/v1/public/events/${eventSlug}/landing-page`)
      .expect(200);

    expect(publicRes.body.event.slug).toBe(eventSlug);
    const visibleSections = publicRes.body.landingPage.sections as Array<{ visible: boolean }>;
    expect(visibleSections.every((s) => s.visible)).toBe(true);
  });
});
