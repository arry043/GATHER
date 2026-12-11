import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../common/crypto/crypto.util';

async function main() {
  if (process.env.NODE_ENV === 'production' && !process.env.ALLOW_DEMO_SEED) {
    console.error('Refusing to run demo seed in production without ALLOW_DEMO_SEED=true.');
    process.exit(1);
  }

  const demoEmail = (process.env.SEED_DEMO_EMAIL || 'organizer@techinnovators.demo')
    .trim()
    .toLowerCase();
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  if (!demoPassword || demoPassword.length < 8) {
    console.error(
      'ERROR: Provide SEED_DEMO_PASSWORD (min 8 chars) to seed the demo organizer account.',
    );
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await hashPassword(demoPassword);

    const user = await prisma.user.upsert({
      where: { email: demoEmail },
      update: {
        fullName: 'Elena Vance',
        passwordHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
      create: {
        email: demoEmail,
        fullName: 'Elena Vance',
        passwordHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      },
    });

    const org = await prisma.organization.upsert({
      where: { slug: 'tech-innovators-society' },
      update: {
        name: 'Tech Innovators Society',
        description:
          'Community of engineers, designers, and founders hosting technical summits and workshops.',
        contactEmail: demoEmail,
        isActive: true,
      },
      create: {
        name: 'Tech Innovators Society',
        slug: 'tech-innovators-society',
        description:
          'Community of engineers, designers, and founders hosting technical summits and workshops.',
        contactEmail: demoEmail,
        isActive: true,
      },
    });

    await prisma.organizationMember.upsert({
      where: {
        organizationId_userId: {
          organizationId: org.id,
          userId: user.id,
        },
      },
      update: { role: 'ORGANIZATION_OWNER' },
      create: {
        organizationId: org.id,
        userId: user.id,
        role: 'ORGANIZATION_OWNER',
      },
    });

    const startAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const endAt = new Date(startAt.getTime() + 8 * 60 * 60 * 1000);

    const event = await prisma.event.upsert({
      where: { slug: 'gather-product-summit-demo' },
      update: {
        status: 'PUBLISHED',
        registrationOpen: true,
      },
      create: {
        organizationId: org.id,
        title: 'GATHER Product & Engineering Summit',
        slug: 'gather-product-summit-demo',
        shortDescription:
          'A full-day summit exploring modern event architecture, design systems, and multi-tenant SaaS.',
        fullDescription:
          'Join builders, product designers, and engineering leaders for hands-on workshops, lightning talks, and live Q&A sessions.',
        category: 'Technology',
        type: 'HYBRID',
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        venueName: 'Civic Innovation Hall',
        venueCity: 'San Francisco',
        venueCountry: 'USA',
        onlinePlatform: 'GATHER Stream',
        startAt,
        endAt,
        timezone: 'America/Los_Angeles',
        organizerName: 'Tech Innovators Society',
        contactEmail: demoEmail,
        registrationOpen: true,
        maxCapacity: 250,
        publishedAt: new Date(),
      },
    });

    const existingTicket = await prisma.ticketCategory.findFirst({
      where: { eventId: event.id },
    });

    if (!existingTicket) {
      await prisma.ticketCategory.createMany({
        data: [
          {
            eventId: event.id,
            organizationId: org.id,
            name: 'General Admission',
            description: 'Full access to all main-stage sessions and workshops.',
            kind: 'FREE',
            quantityTotal: 200,
            position: 0,
            isActive: true,
          },
          {
            eventId: event.id,
            organizationId: org.id,
            name: 'Virtual Pass',
            description: 'Live stream access and digital Q&A participation.',
            kind: 'FREE',
            quantityTotal: 50,
            position: 1,
            isActive: true,
          },
        ],
      });
    }

    const existingForm = await prisma.registrationForm.findUnique({
      where: { eventId: event.id },
    });
    if (!existingForm) {
      await prisma.registrationForm.create({
        data: {
          eventId: event.id,
          organizationId: org.id,
          title: 'Summit Registration',
          description: 'Tell us a bit about yourself to receive your digital QR pass.',
          fields: {
            create: [
              {
                label: 'Full Name',
                type: 'SHORT_TEXT',
                placeholder: 'Jane Doe',
                required: true,
                position: 0,
              },
              {
                label: 'Work Email',
                type: 'EMAIL',
                placeholder: 'jane@company.com',
                required: true,
                position: 1,
              },
              {
                label: 'Role / Track',
                type: 'DROPDOWN',
                required: false,
                position: 2,
                options: {
                  create: [
                    { label: 'Engineering', value: 'engineering', position: 0 },
                    { label: 'Product & Design', value: 'design', position: 1 },
                    { label: 'Operations', value: 'operations', position: 2 },
                  ],
                },
              },
            ],
          },
        },
      });
    }

    console.log(
      JSON.stringify({
        status: 'ok',
        message: 'Demo organization, organizer, and published event seeded.',
        organizationSlug: org.slug,
        eventSlug: event.slug,
        organizerEmail: demoEmail,
      }),
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
