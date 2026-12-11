'use client';

import * as React from 'react';
import Link from 'next/link';
import { Calendar, Plus, RefreshCw, Users } from 'lucide-react';
import type {
  AnalyticsSummaryDto,
  EventDto,
  ParticipantListItemDto,
} from '@gather/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

interface EventsResponse {
  items: EventDto[];
  meta?: { total: number };
}

interface ParticipantsResponse {
  items: ParticipantListItemDto[];
  meta?: { total: number };
}

function buildTrendPolyline(points: Array<{ bucket: string; registrations: number }>): {
  pathD: string;
  lastX: number;
  lastY: number;
  labels: string[];
} {
  if (points.length === 0) {
    return { pathD: '', lastX: 0, lastY: 0, labels: [] };
  }
  const width = 536;
  const height = 140;
  const maxVal = Math.max(1, ...points.map((p) => p.registrations));
  const stepX = points.length > 1 ? width / (points.length - 1) : 0;

  const coords = points.map((p, idx) => {
    const x = points.length === 1 ? width / 2 : Math.round(idx * stepX);
    const y = Math.round(height - (p.registrations / maxVal) * (height - 20) + 10);
    return { x, y };
  });

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const last = coords[coords.length - 1];

  const labelIndices =
    points.length <= 4
      ? points.map((_, idx) => idx)
      : [
          0,
          Math.floor((points.length - 1) / 3),
          Math.floor(((points.length - 1) * 2) / 3),
          points.length - 1,
        ];

  const labels = Array.from(new Set(labelIndices)).map((i) => points[i]?.bucket ?? '');

  return {
    pathD,
    lastX: last?.x ?? 0,
    lastY: last?.y ?? 0,
    labels,
  };
}

export function OrgOverview() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = React.useState<AnalyticsSummaryDto | null>(null);
  const [events, setEvents] = React.useState<EventDto[]>([]);
  const [totalEventsCount, setTotalEventsCount] = React.useState<number>(0);
  const [recentParticipants, setRecentParticipants] = React.useState<ParticipantListItemDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const activeMembership =
    user?.memberships.find((m) => m.organizationId === user.activeOrganizationId) ??
    user?.memberships[0] ??
    null;

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [analyticsRes, eventsRes, participantsRes] = await Promise.all([
        apiFetch<{ analytics: AnalyticsSummaryDto }>('/analytics?granularity=day'),
        apiFetch<EventsResponse>('/events?limit=50'),
        apiFetch<ParticipantsResponse>(
          '/participants?page=1&limit=5&sortBy=submittedAt&sortOrder=desc',
        ),
      ]);
      setAnalytics(analyticsRes.analytics);
      setEvents(eventsRes.items);
      setTotalEventsCount(eventsRes.meta?.total ?? eventsRes.items.length);
      setRecentParticipants(participantsRes.items);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load organization dashboard metrics.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (user?.activeOrganizationId) {
      void loadDashboard();
    }
  }, [user?.activeOrganizationId, loadDashboard]);

  const now = new Date();
  const publishedEvents = events.filter((e) => e.status === 'PUBLISHED');
  const draftEvents = events.filter((e) => e.status === 'DRAFT');
  const upcomingEvents = events
    .filter((e) => e.status !== 'CANCELLED' && new Date(e.startAt) >= now)
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
    .slice(0, 4);

  const metrics = [
    {
      label: 'Total Events',
      delta: `${draftEvents.length} draft${draftEvents.length === 1 ? '' : 's'}`,
      value: String(totalEventsCount),
      accent: false,
    },
    {
      label: 'Published Events',
      delta: publishedEvents.length > 0 ? 'Live now' : 'None live',
      value: String(publishedEvents.length),
      accent: publishedEvents.length > 0,
    },
    {
      label: 'Total Registrations',
      delta: analytics
        ? `${analytics.confirmedRegistrations} confirmed`
        : 'All time',
      value: String(analytics?.totalRegistrations ?? 0),
      accent: (analytics?.totalRegistrations ?? 0) > 0,
    },
    {
      label: 'Upcoming Events',
      delta: `${analytics?.checkedInCount ?? 0} checked in`,
      value: String(upcomingEvents.length),
      accent: false,
    },
  ];

  const trend = buildTrendPolyline(analytics?.registrationsOverTime ?? []);

  return (
    <>
      {/* Welcome Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
            {activeMembership?.organizationName
              ? `Welcome, ${activeMembership.organizationName}`
              : 'Organization overview'}
          </h1>
          <p className="font-body text-body text-slate-gray">
            Live event activity, capacity, and registration metrics for your workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-s12">
          <Link
            href="/dashboard/events"
            className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
          >
            <Plus className="w-4 h-4 mr-s4" />
            New event
          </Link>
          <Link
            href="/dashboard/participants"
            className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
          >
            Manage participants
          </Link>
          <Link
            href="/dashboard/analytics"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            View analytics
          </Link>
        </div>
      </section>

      {error ? (
        <Card variant="outlined" padding="lg" className="flex flex-col sm:flex-row sm:items-center justify-between gap-s12 border-sienna-brown/40">
          <div>
            <p className="font-body text-body-md font-medium text-sienna-brown">
              Failed to load dashboard data
            </p>
            <p className="font-label text-label-sm text-slate-gray">{error}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void loadDashboard()}>
            <RefreshCw className="w-4 h-4 mr-s4" />
            Retry
          </Button>
        </Card>
      ) : null}

      {/* Four Primary Metric Cards */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-s20 items-stretch"
      >
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} variant="outlined" padding="lg" className="flex flex-col gap-s12">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-16" />
              </Card>
            ))
          : metrics.map((metric) => (
              <Card
                key={metric.label}
                variant="outlined"
                padding="lg"
                className="flex flex-col justify-between gap-s12"
              >
                <div className="flex items-center justify-between gap-s8">
                  <span className="font-label text-label-sm text-slate-gray">{metric.label}</span>
                  <span
                    className={cn(
                      'font-label text-label-sm tabular-nums',
                      metric.accent ? 'text-sienna-brown' : 'text-slate-gray',
                    )}
                  >
                    {metric.delta}
                  </span>
                </div>
                <p className="font-subheading text-heading-sm text-ink-black tabular-nums">
                  {metric.value}
                </p>
              </Card>
            ))}
      </section>

      {/* Registration Activity + Upcoming Events */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-s24">
        <Card
          variant="outlined"
          padding="lg"
          className="lg:col-span-7 flex flex-col justify-between gap-s20"
        >
          <div className="flex items-center justify-between gap-s12">
            <div>
              <h2 className="font-body text-body-lg font-medium text-ink-black">
                Registration activity
              </h2>
              <p className="font-label text-label-sm text-slate-gray">
                Daily registrations across your organization
              </p>
            </div>
            <Badge variant="neutral">
              {analytics?.attendanceRatePercent ?? 0}% check-in rate
            </Badge>
          </div>

          {loading ? (
            <Skeleton className="h-40 w-full" />
          ) : trend.pathD ? (
            <>
              <svg
                viewBox="0 0 540 160"
                className="w-full h-40 overflow-visible"
                aria-label="Registration trend"
              >
                <path
                  d={trend.pathD}
                  fill="none"
                  stroke="#5d2a1a"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx={trend.lastX} cy={trend.lastY} r="4" fill="#5d2a1a" />
              </svg>

              <div className="flex items-center justify-between font-label text-label-sm text-ash-gray border-t border-hairline pt-s12">
                {trend.labels.map((label, idx) => (
                  <span key={`${label}-${idx}`}>{label}</span>
                ))}
              </div>
            </>
          ) : (
            <div className="py-s24">
              <EmptyState
                icon={<Users className="w-6 h-6 text-slate-gray" />}
                title="No registrations recorded yet"
                description="Once visitors register for your published events, daily trends will appear here."
              />
            </div>
          )}
        </Card>

        <Card variant="outlined" padding="lg" className="lg:col-span-5 flex flex-col gap-s16">
          <div className="flex items-center justify-between">
            <h2 className="font-body text-body-lg font-medium text-ink-black">Upcoming events</h2>
            <Link
              href="/dashboard/events"
              className="font-label text-label-sm text-ink-black hover:underline"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="flex flex-col gap-s12">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : upcomingEvents.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-6 h-6 text-slate-gray" />}
              title="No upcoming events"
              description="Create your first event to start building a landing page and collecting registrations."
              action={
                <Link
                  href="/dashboard/events"
                  className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
                >
                  Create event
                </Link>
              }
            />
          ) : (
            <div className="flex flex-col divide-y divide-hairline">
              {upcomingEvents.map((event) => (
                <Link
                  key={event.id}
                  href={`/dashboard/events/${event.id}`}
                  className="py-s12 flex items-center justify-between gap-s12 hover:bg-fog-white/60 rounded-r6 px-s4 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-body text-body-md font-medium text-ink-black truncate">
                      {event.title}
                    </p>
                    <p className="font-label text-label-sm text-slate-gray">
                      {new Date(event.startAt).toLocaleDateString()} ·{' '}
                      {event.type === 'ONLINE'
                        ? event.onlinePlatform || 'Online'
                        : event.venueCity || event.venueName || 'In person'}
                    </p>
                  </div>
                  <Badge variant={event.status === 'PUBLISHED' ? 'accent' : 'neutral'}>
                    {event.status}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Recent Registrations Table */}
      <section className="flex flex-col gap-s16">
        <div className="flex items-center justify-between">
          <h2 className="font-body text-body-lg font-medium text-ink-black">
            Recent registrations
          </h2>
          <Link
            href="/dashboard/participants"
            className="font-label text-label-sm text-ink-black hover:underline"
          >
            View all & export CSV →
          </Link>
        </div>

        {loading ? (
          <Card variant="outlined" padding="lg">
            <Skeleton className="h-32 w-full" />
          </Card>
        ) : recentParticipants.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <EmptyState
              icon={<Users className="w-6 h-6 text-slate-gray" />}
              title="No participants yet"
              description="Published events with open ticket categories will list recent registrations here."
            />
          </Card>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Registration ID</TableHead>
                <TableHead>Participant</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Ticket</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentParticipants.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-mono-sm text-slate-gray tabular-nums">
                    {row.referenceCode}
                  </TableCell>
                  <TableCell>{row.participantName || row.participantEmail || 'Guest'}</TableCell>
                  <TableCell className="text-slate-gray">{row.eventTitle}</TableCell>
                  <TableCell className="font-label text-label-sm">
                    {row.ticketName} · {row.quantity}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        row.checkedIn
                          ? 'accent'
                          : row.status === 'CONFIRMED'
                            ? 'neutral'
                            : 'outline'
                      }
                    >
                      {row.checkedIn ? 'Checked in' : row.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </>
  );
}
