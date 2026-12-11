'use client';

import * as React from 'react';
import type { AnalyticsSummaryDto, EventDto } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function DashboardAnalyticsPage() {
  const { pushToast } = useToast();
  const [events, setEvents] = React.useState<EventDto[]>([]);
  const [eventId, setEventId] = React.useState('');
  const [granularity, setGranularity] = React.useState<'day' | 'week' | 'month'>('day');
  const [analytics, setAnalytics] = React.useState<AnalyticsSummaryDto | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void apiFetch<{ items: EventDto[] }>('/events?limit=50')
      .then((res) => setEvents(res.items))
      .catch(() => undefined);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ granularity });
        if (eventId) params.set('eventId', eventId);
        const res = await apiFetch<{ analytics: AnalyticsSummaryDto }>(
          `/analytics?${params.toString()}`,
        );
        if (!cancelled) setAnalytics(res.analytics);
      } catch (err) {
        if (!cancelled) {
          pushToast({
            title: 'Failed to load analytics',
            description: err instanceof ApiError ? err.message : 'Please try again.',
            tone: 'accent',
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId, granularity, pushToast]);

  const maxTrend = Math.max(
    1,
    ...(analytics?.registrationsOverTime.map((r) => r.registrations) ?? [1]),
  );

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
            Analytics
          </h1>
          <p className="font-body text-body text-slate-gray">
            Live registration, capacity, and attendance metrics from PostgreSQL.
          </p>
        </div>

        <div className="flex items-center gap-s12">
          <div className="w-48">
            <Select
              aria-label="Filter analytics by event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            >
              <option value="">All events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-36">
            <Select
              aria-label="Time granularity"
              value={granularity}
              onChange={(e) => setGranularity(e.target.value as 'day' | 'week' | 'month')}
            >
              <option value="day">Daily</option>
              <option value="week">Weekly</option>
              <option value="month">Monthly</option>
            </Select>
          </div>
        </div>
      </div>

      {loading || !analytics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-s20">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-s20">
            <Card variant="outlined" padding="lg">
              <span className="font-label text-label-sm text-slate-gray">Confirmed</span>
              <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
                {analytics.confirmedRegistrations}
              </p>
              <span className="font-label text-label-sm text-ash-gray tabular-nums">
                {analytics.cancelledRegistrations} cancelled
              </span>
            </Card>
            <Card variant="outlined" padding="lg">
              <span className="font-label text-label-sm text-slate-gray">Tickets Allocated</span>
              <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
                {analytics.totalTicketsAllocated}
              </p>
              <span className="font-label text-label-sm text-ash-gray tabular-nums">
                {analytics.remainingCapacity ?? '—'} remaining
              </span>
            </Card>
            <Card variant="outlined" padding="lg">
              <span className="font-label text-label-sm text-slate-gray">Checked In</span>
              <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
                {analytics.checkedInCount}
              </p>
              <span className="font-label text-label-sm text-sienna-brown tabular-nums">
                {analytics.attendanceRatePercent}% attendance rate
              </span>
            </Card>
            <Card variant="outlined" padding="lg">
              <span className="font-label text-label-sm text-slate-gray">Total Capacity</span>
              <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
                {analytics.totalCapacity ?? 'Unlimited'}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-s24">
            <Card variant="outlined" padding="lg" className="lg:col-span-7 flex flex-col gap-s16">
              <h2 className="font-body text-body-lg font-medium text-ink-black">
                Registrations over time ({granularity})
              </h2>
              {analytics.registrationsOverTime.length === 0 ? (
                <p className="font-label text-label-sm text-slate-gray py-s32 text-center">
                  No registration activity in this period yet.
                </p>
              ) : (
                <div className="flex items-end gap-s8 h-48 pt-s16 border-b border-hairline">
                  {analytics.registrationsOverTime.map((pt) => {
                    const heightPct = Math.max(8, Math.round((pt.registrations / maxTrend) * 100));
                    return (
                      <div
                        key={pt.bucket}
                        className="flex-1 flex flex-col items-center justify-end gap-s4 h-full"
                      >
                        <span className="font-mono text-mono-sm text-sienna-brown tabular-nums">
                          {pt.registrations}
                        </span>
                        <div
                          className="w-full max-w-[36px] rounded-t-sm bg-ink-black transition-all"
                          style={{ height: `${heightPct}%` }}
                          title={`${pt.bucket}: ${pt.registrations} registrations`}
                        />
                        <span className="font-label text-label-sm text-ash-gray truncate max-w-full">
                          {pt.bucket.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>

            <Card variant="outlined" padding="lg" className="lg:col-span-5 flex flex-col gap-s16">
              <h2 className="font-body text-body-lg font-medium text-ink-black">
                Ticket distribution
              </h2>
              {analytics.ticketDistribution.length === 0 ? (
                <p className="font-label text-label-sm text-slate-gray">No ticket tiers yet.</p>
              ) : (
                <div className="flex flex-col gap-s16">
                  {analytics.ticketDistribution.map((t) => {
                    const pct =
                      t.quantityTotal > 0
                        ? Math.min(100, Math.round((t.quantityRegistered / t.quantityTotal) * 100))
                        : 0;
                    return (
                      <div key={t.ticketCategoryId} className="flex flex-col gap-s4">
                        <div className="flex items-center justify-between gap-s8">
                          <span className="font-label text-label-sm font-medium text-ink-black truncate">
                            {t.ticketName}
                          </span>
                          <div className="flex items-center gap-s8 shrink-0">
                            {t.isSoldOut ? <Badge variant="accent">Sold out</Badge> : null}
                            <span className="font-label text-label-sm text-slate-gray tabular-nums">
                              {t.quantityRegistered} / {t.quantityTotal}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-mist-gray overflow-hidden">
                          <div className="h-full bg-ink-black" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
