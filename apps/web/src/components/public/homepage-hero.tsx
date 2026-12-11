import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function HomepageHero() {
  return (
    <section className="w-full max-w-container mx-auto px-s16 sm:px-s32 pt-s40 sm:pt-s64 pb-s64 sm:pb-s96 relative">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-s32 items-center">
        {/* Left Floating Artifacts */}
        <div className="hidden lg:flex lg:col-span-3 flex-col gap-s24">
          <Card variant="elevated" padding="md">
            <div className="flex items-center justify-between mb-s12">
              <span className="font-label text-label-sm text-ink-black">Ticket tiers</span>
              <span className="font-label text-label-sm text-slate-gray">Free</span>
            </div>
            <div className="divide-y divide-hairline">
              <div className="py-s8 flex items-center justify-between">
                <span className="font-label text-label-sm text-ink-black">General Pass</span>
                <span className="font-label text-label-sm text-slate-gray tabular-nums">
                  640 / 750
                </span>
              </div>
              <div className="py-s8 flex items-center justify-between">
                <span className="font-label text-label-sm text-ink-black">Student Pass</span>
                <span className="font-label text-label-sm text-slate-gray tabular-nums">
                  202 / 250
                </span>
              </div>
              <div className="py-s8 flex items-center justify-between">
                <span className="font-label text-label-sm text-ink-black">VIP Pass</span>
                <span className="font-label text-label-sm text-sienna-brown tabular-nums">
                  Sold out
                </span>
              </div>
            </div>
          </Card>

          <Card variant="elevated" padding="sm" className="flex items-center gap-s12">
            <Avatar initials="ML" size="md" tone="accent" label="Maya Lin" />
            <div className="min-w-0">
              <p className="font-label text-label-sm font-medium text-ink-black">
                Maya Lin checked in
              </p>
              <p className="font-mono text-mono-sm text-slate-gray tabular-nums">
                GTH-2027-8841 · 2m ago
              </p>
            </div>
          </Card>
        </div>

        {/* Center Editorial Headline */}
        <div className="lg:col-span-6 text-center flex flex-col items-center gap-s24 py-s24">
          <span className="font-label text-label-sm text-ash-gray">
            Event Management &amp; Registration SaaS
          </span>
          <h1 className="font-display text-display-mobile sm:text-heading-lg lg:text-display text-ink-black text-balance">
            Events, <em className="italic">composed</em> on warm paper.
          </h1>
          <p className="font-body text-body text-slate-gray max-w-prose text-pretty">
            Build editorial event websites without code, configure dynamic registration forms, issue
            QR tickets, and manage attendees from one quiet workspace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-s12 pt-s8">
            <Link
              href="/register"
              className={cn(buttonVariants({ variant: 'primary', size: 'lg' }))}
            >
              Get started
            </Link>
            <Link
              href="/explore"
              className={cn(buttonVariants({ variant: 'secondary', size: 'lg' }))}
            >
              Explore events
            </Link>
          </div>
        </div>

        {/* Right Floating Artifacts */}
        <div className="hidden lg:flex lg:col-span-3 flex-col gap-s24">
          <Card variant="elevated" padding="md">
            <div className="flex items-baseline justify-between mb-s4">
              <span className="font-label text-label-sm text-slate-gray">Registrations</span>
              <span className="font-label text-label-sm text-sienna-brown tabular-nums">
                ↑ 5.5x
              </span>
            </div>
            <p className="font-body text-heading-sm text-ink-black tabular-nums mb-s12">2,418</p>
            <svg
              viewBox="0 0 220 56"
              className="w-full h-14 overflow-visible"
              aria-label="Registration growth chart"
            >
              <path
                d="M2 48 C 35 46, 55 34, 85 36 C 115 38, 138 18, 165 14 C 185 11, 202 6, 218 4"
                fill="none"
                stroke="#5d2a1a"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="218" cy="4" r="3.5" fill="#5d2a1a" />
            </svg>
            <div className="flex justify-between text-label-sm text-ash-gray pt-s8">
              <span>Aug</span>
              <span>Sep</span>
              <span>Oct</span>
              <span>Nov</span>
            </div>
          </Card>

          <Card
            variant="elevated"
            padding="sm"
            className="rounded-lg flex items-center justify-between gap-s12"
          >
            <span className="font-body text-body-md text-slate-gray">Draft summit schedule…</span>
            <span
              aria-hidden="true"
              className="w-s40 h-s40 rounded-full bg-ink-black text-paper-white flex items-center justify-center shrink-0"
            >
              <ArrowUp className="h-4 w-4" />
            </span>
          </Card>
        </div>
      </div>
    </section>
  );
}
