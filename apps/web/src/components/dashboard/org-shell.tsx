'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Calendar,
  ChevronsUpDown,
  HelpCircle,
  LayoutDashboard,
  Plus,
  QrCode,
  Search,
  Settings,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { AppShell, type NavItem } from '@/components/layout/app-shell';
import { type BreadcrumbItem } from '@/components/layout/breadcrumbs';
import { Avatar } from '@/components/ui/avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const ORG_NAV_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Events', href: '/dashboard/events', icon: <Calendar className="h-4 w-4" /> },
  { label: 'Participants', href: '/dashboard/participants', icon: <Users className="h-4 w-4" /> },
  { label: 'Analytics', href: '/dashboard/analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { label: 'Check-in', href: '/dashboard/check-in', icon: <QrCode className="h-4 w-4" /> },
  { label: 'Team', href: '/dashboard/team', icon: <UserCheck className="h-4 w-4" /> },
  { label: 'Settings', href: '/dashboard/settings', icon: <Settings className="h-4 w-4" /> },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/events': 'Events',
  '/dashboard/events/new': 'Create Event',
  '/dashboard/participants': 'Participants',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/check-in': 'Check-in',
  '/dashboard/team': 'Team',
  '/dashboard/settings': 'Settings',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'OR';
}

export function OrgShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, sessionExpired, logout, switchOrganization } = useAuth();
  const { pushToast } = useToast();
  const [resending, setResending] = React.useState(false);

  React.useEffect(() => {
    if (!isLoading && !user) {
      if (sessionExpired) {
        pushToast({
          title: 'Session expired',
          description: 'Please sign in again to continue.',
          tone: 'accent',
        });
      }
      router.replace('/login');
    }
  }, [isLoading, user, sessionExpired, router, pushToast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-fog-white flex items-center justify-center p-s24">
        <Card variant="outlined" padding="lg" className="w-full max-w-md flex flex-col gap-s16">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-24 w-full" />
        </Card>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const activeMembership =
    user.memberships.find((m) => m.organizationId === user.activeOrganizationId) ??
    user.memberships[0] ??
    null;

  if (!activeMembership) {
    return (
      <div className="min-h-screen bg-fog-white flex items-center justify-center p-s24">
        <Card
          variant="outlined"
          padding="lg"
          className="w-full max-w-md text-center flex flex-col gap-s16"
        >
          <h1 className="font-heading text-heading-mobile text-ink-black">Access restricted</h1>
          <p className="font-label text-label-sm text-slate-gray">
            Your account does not belong to an active organization workspace.
          </p>
          <div className="flex justify-center gap-s12">
            <Link href="/" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}>
              Return home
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

  const currentTitle = ROUTE_TITLES[pathname] ?? 'Workspace';
  const breadcrumbs: BreadcrumbItem[] =
    pathname === '/dashboard'
      ? [{ label: activeMembership.organizationName }, { label: 'Overview' }]
      : [{ label: activeMembership.organizationName, href: '/dashboard' }, { label: currentTitle }];

  async function handleResendVerification() {
    setResending(true);
    try {
      await apiFetch('/auth/resend-verification', { method: 'POST' });
      pushToast({
        title: 'Verification email sent',
        description: 'Check your inbox for the verification link.',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to resend verification',
        description: err instanceof ApiError ? err.message : 'Please try again shortly.',
        tone: 'accent',
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <AppShell
      brandLabel="GATHER"
      brandHref="/dashboard"
      scopeBadge="Org"
      navItems={ORG_NAV_ITEMS}
      navAriaLabel="Organization navigation"
      breadcrumbs={breadcrumbs}
      sidebarHeaderSlot={
        <DropdownMenu
          align="left"
          label="Switch organization"
          trigger={
            <div className="w-full rounded-xl border border-hairline bg-fog-white px-s12 py-s8 flex items-center justify-between gap-s8 hover:bg-mist-gray transition-colors duration-state-change cursor-pointer">
              <div className="min-w-0">
                <p className="font-label text-label-sm font-medium text-ink-black truncate">
                  {activeMembership.organizationName}
                </p>
                <p className="font-label text-label-sm text-slate-gray truncate">
                  {activeMembership.role === 'ORGANIZATION_OWNER' ? 'Owner' : 'Member'}
                </p>
              </div>
              <ChevronsUpDown className="h-4 w-4 text-slate-gray shrink-0" aria-hidden="true" />
            </div>
          }
          items={user.memberships.map((m) => ({
            label: m.organizationName,
            onSelect: async () => {
              if (m.organizationId === activeMembership.organizationId) return;
              await switchOrganization(m.organizationId);
              router.refresh();
            },
          }))}
        />
      }
      sidebarFooterSlot={
        <>
          <Link
            href="/about"
            className="flex items-center gap-s12 px-s12 py-s8 font-label text-label-sm text-slate-gray hover:text-ink-black transition-colors duration-state-change"
          >
            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Help &amp; Support</span>
          </Link>

          <DropdownMenu
            align="left"
            label="User profile menu"
            trigger={
              <div className="flex items-center gap-s12 px-s12 py-s8 rounded-xl hover:bg-mist-gray transition-colors duration-state-change cursor-pointer">
                <Avatar
                  initials={getInitials(user.fullName)}
                  size="sm"
                  tone="accent"
                  label={user.fullName}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-label text-label-sm font-medium text-ink-black truncate">
                    {user.fullName}
                  </p>
                  <p className="font-label text-label-sm text-slate-gray truncate">{user.email}</p>
                </div>
              </div>
            }
            items={[
              { label: 'Organization settings', href: '/dashboard/settings' },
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
      topBarRightSlot={
        <>
          <div className="w-64 hidden md:block">
            <Input
              type="search"
              placeholder="Search events or attendees…"
              aria-label="Search events or attendees"
              leadingIcon={<Search className="h-4 w-4" />}
              className="rounded-full bg-fog-white"
            />
          </div>
          <Link
            href="/dashboard/events/new"
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create event</span>
          </Link>
        </>
      }
    >
      {!user.emailVerified ? (
        <div
          role="status"
          className="rounded-2xl bg-blush-peach px-s20 py-s12 flex flex-col sm:flex-row sm:items-center justify-between gap-s12"
        >
          <p className="font-label text-label-sm text-sienna-brown">
            Your email address ({user.email}) is not verified yet. Verify it to secure your
            workspace.
          </p>
          <Button
            variant="primary"
            size="sm"
            isLoading={resending}
            onClick={handleResendVerification}
          >
            Resend verification
          </Button>
        </div>
      ) : null}

      {children}
    </AppShell>
  );
}
