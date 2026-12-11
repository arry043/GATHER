import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const CAPABILITIES = [
  {
    eyebrow: 'No-Code Studio',
    title: 'Landing Page Builder',
    description:
      'Switch between Editorial, Conference, and Creative templates. Reorder speakers, schedules, and FAQs with live device previews.',
    cta: 'Open builder →',
    href: '/dashboard',
  },
  {
    eyebrow: 'Dynamic Intake',
    title: 'Registration Form Builder',
    description:
      'Configure custom fields, validation rules, and free ticket tiers with automatic capacity caps and waitlist handoff.',
    cta: 'Configure forms →',
    href: '/dashboard',
  },
  {
    eyebrow: 'On-Site Operations',
    title: 'QR Tickets & Check-in',
    description:
      'Issue downloadable QR passes on registration and scan attendees at the door from any smartphone or tablet.',
    cta: 'Explore check-in →',
    href: '/dashboard/check-in',
  },
];

export function HomepageSections() {
  return (
    <>
      {/* Alternating Fog White Section: Core Platform Capabilities */}
      <section id="how-it-works" className="w-full bg-fog-white py-s64 sm:py-s80">
        <div className="max-w-container mx-auto px-s16 sm:px-s32">
          <div className="max-w-2xl mb-s40">
            <span className="font-label text-label-sm text-ash-gray block mb-s8">Platform</span>
            <h2 className="font-heading text-heading-mobile sm:text-heading lg:text-heading-lg text-ink-black text-balance mb-s16">
              Everything an organizer needs, <em className="italic">without</em> the clutter.
            </h2>
            <p className="font-body text-body text-slate-gray">
              Designed for universities, conferences, and communities running high-attendance events
              from first draft to venue check-in.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-s24 items-stretch">
            {CAPABILITIES.map((item) => (
              <Card
                key={item.title}
                variant="filled"
                padding="lg"
                className="flex flex-col justify-between gap-s20 h-full"
              >
                <div>
                  <span className="font-label text-label-sm text-ash-gray block mb-s8">
                    {item.eyebrow}
                  </span>
                  <h3 className="font-body text-body-lg font-medium text-ink-black mb-s8">
                    {item.title}
                  </h3>
                  <p className="font-body text-body-md text-ink-black">{item.description}</p>
                </div>
                <Link
                  href={item.href}
                  className="font-body text-body-md text-ink-black hover:underline"
                >
                  {item.cta}
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Paper White Section: Single Editorial Blush Peach Spotlight */}
      <section className="w-full bg-paper-white py-s64 sm:py-s80">
        <div className="max-w-container mx-auto px-s16 sm:px-s32">
          <Card
            variant="accent"
            padding="xl"
            className="grid grid-cols-1 lg:grid-cols-12 gap-s32 items-center"
          >
            <div className="lg:col-span-8">
              <span className="font-label text-label-sm text-sienna-brown block mb-s12">
                Customer spotlight
              </span>
              <h2 className="font-heading text-heading-mobile sm:text-heading text-sienna-brown mb-s16">
                “We launched National Technology Summit 2027 in one afternoon and checked in 1,400
                attendees with zero lines.”
              </h2>
              <p className="font-body text-body-md text-sienna-brown">
                Elena Vance, Program Director at Tech Innovators Society
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link
                href="/explore"
                className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}
              >
                Read the story →
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
