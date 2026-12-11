'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, Calendar, Flag, LayoutDashboard, Settings, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AppShell, type NavItem } from '@/components/layout/app-shell';
import { type BreadcrumbItem } from '@/components/layout/breadcrumbs';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/admin', icon: <LayoutDashboard className="h-4 w-4" /> },
  {
    label: 'Organizations',
    href: '/admin/organizations',
    icon: <Building2 className="h-4 w-4" />,
  },
  { label: 'Events', href: '/admin/events', icon: <Calendar className="h-4 w-4" /> },
  { label: 'Reports', href: '/admin/reports', icon: <Flag className="h-4 w-4" /> },
  {
    label: 'Activity & Logs',
    href: '/admin/settings',
    icon: <Settings className="h-4 w-4" />,
  },
];

const ADMIN_ROUTE_TITLES: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/organizations': 'Organizations',
  '/admin/events': 'Events',
  '/admin/reports': 'Reports',
  '/admin/settings': 'Activity & Logs',
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  React.useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-fog-white flex items-center justify-center p-s24">
        <Skeleton className="h-48 w-full max-w-md" />
      </div>
    );
  }

  if (!user) return null;

  if (!user.isPlatformAdmin) {
    return (
      <div className="min-h-screen bg-fog-white flex items-center justify-center p-s24">
        <Card
          variant="outlined"
          padding="lg"
          className="w-full max-w-md text-center flex flex-col gap-s16"
        >
          <h1 className="font-heading text-heading-mobile text-ink-black">
            Platform admin access required
          </h1>
          <p className="font-label text-label-sm text-slate-gray">
            Your account does not have platform administrator permissions.
          </p>
          <div className="flex justify-center gap-s12">
            <Link
              href="/dashboard"
              className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
            >
              Organization dashboard
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
            >
              Sign out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const currentTitle = ADMIN_ROUTE_TITLES[pathname] ?? 'Administration';
  const breadcrumbs: BreadcrumbItem[] =
    pathname === '/admin'
      ? [{ label: 'Platform Admin' }, { label: 'Overview' }]
      : [{ label: 'Platform Admin', href: '/admin' }, { label: currentTitle }];

  return (
    <AppShell
      brandLabel="GATHER"
      brandHref="/admin"
      scopeBadge="Admin"
      navItems={ADMIN_NAV_ITEMS}
      navAriaLabel="Platform administration navigation"
      breadcrumbs={breadcrumbs}
      sidebarHeaderSlot={
        <div className="rounded-xl border border-hairline bg-fog-white px-s12 py-s8 flex items-center gap-s8">
          <ShieldCheck className="h-4 w-4 text-sienna-brown shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-label text-label-sm font-medium text-ink-black truncate">
              Platform Console
            </p>
            <p className="font-label text-label-sm text-slate-gray truncate">Global governance</p>
          </div>
        </div>
      }
      sidebarFooterSlot={
        <>
          <Link
            href="/"
            className="flex items-center gap-s12 px-s12 py-s8 font-label text-label-sm text-slate-gray hover:text-ink-black"
          >
            <span>Return to public site →</span>
          </Link>
          <DropdownMenu
            align="left"
            label="Admin profile menu"
            trigger={
              <div className="flex items-center gap-s12 px-s12 py-s8 rounded-xl hover:bg-mist-gray cursor-pointer">
                <Avatar initials="PA" size="sm" tone="solid" label={user.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="font-label text-label-sm font-medium text-ink-black truncate">
                    {user.fullName}
                  </p>
                  <p className="font-label text-label-sm text-slate-gray truncate">
                    Platform Admin
                  </p>
                </div>
              </div>
            }
            items={[
              { label: 'Activity logs', href: '/admin/settings' },
              { label: 'Public website', href: '/' },
              {
                label: 'Sign out',
                tone: 'accent',
                onSelect: async () => {
                  await logout();
                  router.push('/login');
                },
              },
            ]}
          />
        </>
      }
      topBarRightSlot={<Badge variant="outline">Platform Admin</Badge>}
    >
      {children}
    </AppShell>
  );
}
