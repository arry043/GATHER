import type { Metadata } from 'next';
import Link from 'next/link';
import type {
  EventCapacitySummaryDto,
  EventDto,
  LandingPageDto,
  RegistrationFormDto,
  TicketCategoryDto,
} from '@gather/shared';
import { LandingPageRenderer } from '@/components/landing-page/section-renderer';
import { PublicRegistrationFlow } from '@/components/public/public-registration-flow';
import { Avatar } from '@/components/ui/avatar';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { getPublicEnv } from '@/lib/env';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface PublicEventBundle {
  event: EventDto;
  landingPage: LandingPageDto;
  tickets: TicketCategoryDto[];
  capacitySummary: EventCapacitySummaryDto;
  form: RegistrationFormDto;
}

async function fetchPublicEventBundle(slug: string): Promise<PublicEventBundle | null> {
  const { NEXT_PUBLIC_API_URL } = getPublicEnv();
  try {
    const lpRes = await fetch(`${NEXT_PUBLIC_API_URL}/public/events/${slug}/landing-page`, {
      cache: 'no-store',
    });
    if (!lpRes.ok) return null;
    const lpData = (await lpRes.json()) as { event: EventDto; landingPage: LandingPageDto };

    const [tktRes, formRes] = await Promise.all([
      fetch(`${NEXT_PUBLIC_API_URL}/public/events/${slug}/tickets`, { cache: 'no-store' }),
      fetch(`${NEXT_PUBLIC_API_URL}/public/events/${slug}/form`, { cache: 'no-store' }),
    ]);

    if (!tktRes.ok || !formRes.ok) return null;

    const tktData = (await tktRes.json()) as {
      tickets: TicketCategoryDto[];
      capacitySummary: EventCapacitySummaryDto;
    };
    const formData = (await formRes.json()) as { form: RegistrationFormDto };

    return {
      event: lpData.event,
      landingPage: lpData.landingPage,
      tickets: tktData.tickets,
      capacitySummary: tktData.capacitySummary,
      form: formData.form,
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();
  const bundle = await fetchPublicEventBundle(slug);

  if (!bundle) {
    return {
      title: 'Event Not Available — GATHER',
      robots: { index: false, follow: false },
    };
  }

  const { event } = bundle;
  const canonical = `${NEXT_PUBLIC_APP_URL}/event/${event.slug}`;
  const description =
    event.shortDescription ??
    event.fullDescription?.slice(0, 160) ??
    `Register for ${event.title} on GATHER.`;

  return {
    title: `${event.title} — GATHER`,
    description,
    alternates: { canonical },
    robots:
      event.visibility === 'PUBLIC'
        ? { index: true, follow: true }
        : { index: false, follow: false },
    openGraph: {
      title: event.title,
      description,
      url: canonical,
      type: 'website',
      ...(event.coverImageUrl ? { images: [{ url: event.coverImageUrl }] } : {}),
    },
  };
}

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const bundle = await fetchPublicEventBundle(slug);

  if (!bundle) {
    return (
      <div className="max-w-container mx-auto px-s16 sm:px-s32 py-s64">
        <EmptyState
          title="Event not available"
          description="This event may still be in draft, cancelled, or no longer publicly listed."
          action={
            <Link
              href="/explore"
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
            >
              Explore published events
            </Link>
          }
        />
      </div>
    );
  }

  const { event, landingPage, tickets, capacitySummary, form } = bundle;
  const orgName = event.organizationName ?? 'GATHER';
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.startAt,
    endDate: event.endAt,
    eventStatus: 'https://schema.org/EventScheduled',
    ...(event.coverImageUrl ? { image: [event.coverImageUrl] } : {}),
    ...(event.shortDescription ? { description: event.shortDescription } : {}),
    organizer: {
      '@type': 'Organization',
      name: orgName,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Event Sub-Header */}
      <div className="w-full max-w-container mx-auto px-s16 sm:px-s32 py-s16 flex items-center justify-between gap-s16 border-b border-hairline">
        <div className="flex items-center gap-s12 min-w-0">
          <Avatar initials={orgName.slice(0, 2)} size="sm" tone="accent" label={orgName} />
          <span className="font-body text-body-md font-medium text-ink-black truncate">
            {orgName}
          </span>
        </div>

        <nav aria-label="Event sections" className="hidden md:flex items-center gap-s24">
          <a href="#about" className="font-label text-label-sm text-ink-black hover:underline">
            About
          </a>
          <a href="#schedule" className="font-label text-label-sm text-ink-black hover:underline">
            Schedule
          </a>
          <a href="#speakers" className="font-label text-label-sm text-ink-black hover:underline">
            Speakers
          </a>
          <a href="#tickets" className="font-label text-label-sm text-ink-black hover:underline">
            Tickets
          </a>
        </nav>

        <a href="#register" className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}>
          Register now
        </a>
      </div>

      {/* Dynamic Landing Page */}
      <LandingPageRenderer landingPage={landingPage} event={event} />

      {/* Authoritative Ticket Selection + Dynamic Form Registration */}
      <PublicRegistrationFlow
        event={event}
        tickets={tickets}
        capacitySummary={capacitySummary}
        form={form}
      />
    </>
  );
}
