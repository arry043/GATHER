'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Breadcrumbs, type BreadcrumbItem } from './breadcrumbs';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export interface AppShellProps {
  brandLabel: string;
  brandHref: string;
  scopeBadge: string;
  navItems: NavItem[];
  navAriaLabel: string;
  breadcrumbs: BreadcrumbItem[];
  sidebarHeaderSlot?: React.ReactNode;
  sidebarFooterSlot?: React.ReactNode;
  topBarRightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export function AppShell({
  brandLabel,
  brandHref,
  scopeBadge,
  navItems,
  navAriaLabel,
  breadcrumbs,
  sidebarHeaderSlot,
  sidebarFooterSlot,
  topBarRightSlot,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-s20">
      <div className="flex flex-col gap-s24">
        <div className="flex items-center justify-between px-s8">
          <Link href={brandHref} className="font-body text-body-lg font-medium text-ink-black">
            {brandLabel}
          </Link>
          <span className="font-label text-label-sm text-ash-gray">{scopeBadge}</span>
        </div>

        {sidebarHeaderSlot}

        <nav aria-label={navAriaLabel} className="flex flex-col gap-s4">
          {navItems.map((item) => {
            const isActive =
              item.href === brandHref
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-s12 rounded-full px-s16 py-s8 font-body text-body-md transition-colors duration-state-change',
                  isActive
                    ? 'bg-ink-black text-paper-white'
                    : 'text-slate-gray hover:bg-mist-gray hover:text-ink-black',
                )}
              >
                <span className="shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {sidebarFooterSlot ? (
        <div className="flex flex-col gap-s8 pt-s20 border-t border-hairline">
          {sidebarFooterSlot}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-fog-white text-ink-black flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-60 min-h-screen bg-paper-white border-r border-hairline shrink-0">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-ink-black/40"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileOpen(false);
            }
          }}
        >
          <aside
            aria-label={navAriaLabel}
            className="w-64 max-w-[80vw] h-full bg-paper-white border-r border-hairline overflow-y-auto relative"
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-s12 top-s16 w-s32 h-s32 rounded-full border border-hairline flex items-center justify-center text-ink-black hover:bg-mist-gray"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-paper-white border-b border-hairline px-s16 sm:px-s32 py-s16 flex items-center justify-between gap-s16">
          <div className="flex items-center gap-s12 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-s40 h-s40 rounded-full border border-hairline flex items-center justify-center text-ink-black hover:bg-mist-gray shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <Breadcrumbs items={breadcrumbs} className="truncate" />
          </div>

          {topBarRightSlot ? (
            <div className="flex items-center gap-s12 sm:gap-s16 shrink-0">{topBarRightSlot}</div>
          ) : null}
        </header>

        <main className="p-s16 sm:p-s32 max-w-container w-full mx-auto flex-1 flex flex-col gap-s32">
          {children}
        </main>
      </div>
    </div>
  );
}
