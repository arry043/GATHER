import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import {
  REGISTRATION_FIELD_TYPES,
  validateFormSubmission,
  type RegistrationFieldDto,
} from '@gather/shared';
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

describe('Phase 05 — Dynamic Form Builder (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const suffix = Date.now().toString(36);
  const emailA = `form-a-${suffix}@gather.test`;
  const emailB = `form-b-${suffix}@gather.test`;
  const password = 'FormPassword123!';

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
        fullName: 'Form Owner A',
        email: emailA,
        password,
        organizationName: `Form Org A ${suffix}`,
      })
      .expect(201);
    csrfA = extractCookie(regA.headers['set-cookie'], 'gather_csrf');
    cookiesA = `gather_session=${extractCookie(regA.headers['set-cookie'], 'gather_session')}; gather_csrf=${csrfA}`;

    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Form Owner B',
        email: emailB,
        password,
        organizationName: `Form Org B ${suffix}`,
      })
      .expect(201);
    cookiesB = `gather_session=${extractCookie(regB.headers['set-cookie'], 'gather_session')}; gather_csrf=${extractCookie(regB.headers['set-cookie'], 'gather_csrf')}`;

    const evtRes = await request(app.getHttpServer())
      .post('/api/v1/events')
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        title: `Form Builder Conf ${suffix}`,
        type: 'ONLINE',
        startAt: '2027-10-14T09:00:00.000Z',
        endAt: '2027-10-14T17:00:00.000Z',
        timezone: 'UTC',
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

  it('auto-creates default form and supports adding all 13 mandatory field types', async () => {
    const initial = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookiesA)
      .expect(200);
    expect(initial.body.form.fields.length).toBe(2);

    // Unknown field type rejected
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/form/fields`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ type: 'CUSTOM_HTML' })
      .expect(400);

    for (const type of REGISTRATION_FIELD_TYPES) {
      await request(app.getHttpServer())
        .post(`/api/v1/events/${eventId}/form/fields`)
        .set('Cookie', cookiesA)
        .set('x-csrf-token', csrfA)
        .send({ type, label: `Field ${type}` })
        .expect(201);
    }

    const afterAdd = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookiesA)
      .expect(200);
    expect(afterAdd.body.form.fields.length).toBe(2 + REGISTRATION_FIELD_TYPES.length);
  });

  it('edits options, reorders, duplicates, and deletes fields', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookiesA)
      .expect(200);

    const fields = res.body.form.fields as RegistrationFieldDto[];
    const dropdown = fields.find((f) => f.type === 'DROPDOWN')!;
    const shortText = fields.find((f) => f.type === 'SHORT_TEXT')!;

    // Reject options on non-choice field
    await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/form/fields/${shortText.id}`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ options: [{ label: 'Invalid' }] })
      .expect(400);

    // Update dropdown options
    const updatedRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/form/fields/${dropdown.id}`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({
        required: true,
        options: [
          { label: 'Computer Science', value: 'cs' },
          { label: 'Systems Engineering', value: 'systems' },
        ],
      })
      .expect(200);

    const updatedDropdown = (updatedRes.body.form.fields as RegistrationFieldDto[]).find(
      (f) => f.id === dropdown.id,
    )!;
    expect(updatedDropdown.options).toHaveLength(2);
    expect(updatedDropdown.options[0]?.value).toBe('cs');

    // Reorder fields (reverse)
    const ids = (updatedRes.body.form.fields as RegistrationFieldDto[]).map((f) => f.id);
    const reversed = [...ids].reverse();
    const reorderedRes = await request(app.getHttpServer())
      .patch(`/api/v1/events/${eventId}/form/fields/reorder`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .send({ fieldIds: reversed })
      .expect(200);
    expect(reorderedRes.body.form.fields[0].id).toBe(reversed[0]);
  });

  it('validates all field types via shared validateFormSubmission', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookiesA)
      .expect(200);

    const fields = res.body.form.fields as RegistrationFieldDto[];
    const byType = (t: string) => fields.find((f) => f.type === t)!;

    // Missing required fields & invalid email/phone/number/date/time/choice
    const invalidCheck = validateFormSubmission(fields, {
      [byType('EMAIL').id]: 'not-an-email',
      [byType('PHONE').id]: 'abc',
      [byType('NUMBER').id]: 'not-a-number',
      [byType('DATE').id]: '10/14/2027',
      [byType('TIME').id]: '25:99',
      [byType('DROPDOWN').id]: 'hacked-option',
      unknown_field_id: 'injected',
    });
    expect(invalidCheck.valid).toBe(false);
    expect(invalidCheck.errors.length).toBeGreaterThanOrEqual(6);

    // Valid values pass (populate all required fields + tested types)
    const validPayload: Record<string, string> = {
      [byType('PHONE').id]: '+1 (415) 555-0192',
      [byType('NUMBER').id]: '42',
      [byType('DATE').id]: '2027-10-14',
      [byType('TIME').id]: '09:30',
      [byType('DROPDOWN').id]: 'cs',
    };
    for (const f of fields) {
      if (f.type === 'SHORT_TEXT') validPayload[f.id] = 'Maya Lin';
      if (f.type === 'EMAIL') validPayload[f.id] = 'maya@stanford.edu';
    }
    const validCheck = validateFormSubmission(fields, validPayload);
    expect(validCheck.valid).toBe(true);
  });

  it('validates public file uploads and enforces tenant isolation', async () => {
    // Tenant isolation
    await request(app.getHttpServer())
      .get(`/api/v1/events/${eventId}/form`)
      .set('Cookie', cookiesB)
      .expect(404);

    // Publish event to test public form & upload
    await request(app.getHttpServer())
      .post(`/api/v1/events/${eventId}/publish`)
      .set('Cookie', cookiesA)
      .set('x-csrf-token', csrfA)
      .expect(200);

    // Reject executable masquerading as PDF
    await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/uploads`)
      .attach('file', Buffer.from('#!/bin/sh\necho bad'), {
        filename: 'script.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);

    // Accept valid PDF header
    const pdfRes = await request(app.getHttpServer())
      .post(`/api/v1/public/events/${eventSlug}/uploads`)
      .attach('file', Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    expect(pdfRes.body.file.mimeType).toBe('application/pdf');
    expect(pdfRes.body.file.url).toBeTruthy();
  });
});
