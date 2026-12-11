'use client';

import * as React from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const PUBLIC_NAV_LINKS = [
  { label: 'Product', href: '/features' },
  { label: 'Explore Events', href: '/explore' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About', href: '/about' },
];

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="w-full max-w-container mx-auto px-s16 sm:px-s32 py-s24 flex items-center justify-between gap-s24 relative">
      <Link href="/" className="font-body text-body-lg font-medium tracking-tight text-ink-black">
        GATHER
      </Link>

      <nav aria-label="Primary" className="hidden md:flex items-center gap-s32">
        {PUBLIC_NAV_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="font-body text-body-md text-ink-black hover:underline transition-colors duration-state-change"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-s12 sm:gap-s16">
        <Link
          href="/login"
          className="hidden sm:inline-block font-body text-body-md text-ink-black hover:underline"
        >
          Log in
        </Link>
        <Link href="/register" className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}>
          Get started
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden w-s40 h-s40 rounded-full border border-hairline flex items-center justify-center text-ink-black hover:bg-mist-gray"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen ? (
        <div className="absolute left-s16 right-s16 top-full z-40 mt-s8 rounded-2xl border border-hairline bg-paper-white p-s20 shadow-elevated md:hidden">
          <nav aria-label="Mobile primary" className="flex flex-col gap-s12">
            {PUBLIC_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="font-body text-body-md text-ink-black py-s4 hover:underline"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-s12 border-t border-hairline flex items-center justify-between gap-s12">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="font-body text-body-md text-ink-black hover:underline"
              >
                Log in
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
              >
                Dashboard
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
