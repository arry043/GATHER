'use client';

import * as React from 'react';
import Link from 'next/link';
import { Calendar, Search } from 'lucide-react';
import type { EventDto } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export default function ExplorePage() {
  const [events, setEvents] = React.useState<EventDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState('');

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '12' });
        if (search.trim()) params.set('search', search.trim());
        if (typeFilter) params.set('type', typeFilter);

        const res = await apiFetch<{ items: EventDto[] }>(`/public/events?${params.toString()}`);
        if (!cancelled) setEvents(res.items);
      } catch {
        if (!cancelled) setEvents([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [search, typeFilter]);

  return (
    <div className="max-w-container mx-auto px-s16 sm:px-s32 py-s40 sm:py-s64 flex flex-col gap-s32">
      <div className="max-w-2xl">
        <span className="font-label text-label-sm text-ash-gray block mb-s8">Public Directory</span>
        <h1 className="font-heading text-heading-mobile sm:text-heading-lg text-ink-black mb-s12">
          Explore published events
        </h1>
        <p className="font-body text-body text-slate-gray">
          Discover upcoming conferences, summits, and community gatherings hosted on GATHER.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-s12">
        <div className="sm:col-span-8">
          <Input
            type="search"
            placeholder="Search events…"
            aria-label="Search public events"
            leadingIcon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filter by format"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">All formats</option>
            <option value="OFFLINE">In-person</option>
            <option value="ONLINE">Online</option>
            <option value="HYBRID">Hybrid</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-s24">
          {[1, 2, 3].map((idx) => (
            <Card key={idx} variant="outlined" padding="lg" className="flex flex-col gap-s12">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No published events yet"
          description="Published public events will appear here automatically."
          action={
            <Link
              href="/register"
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
            >
              Host an event
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-s24 items-stretch">
          {events.map((evt) => (
            <Card
              key={evt.id}
              variant="outlined"
              padding="none"
              className="flex flex-col justify-between overflow-hidden"
            >
              <div>
                <div className="h-44 bg-mist-gray border-b border-hairline overflow-hidden flex items-center justify-center">
                  {evt.coverImageUrl ? (
                    <img
                      src={evt.coverImageUrl}
                      alt={evt.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-label text-label-sm text-ash-gray">GATHER Event</span>
                  )}
                </div>
                <div className="p-s24 flex flex-col gap-s8">
                  <div className="flex items-center justify-between gap-s8">
                    <Badge variant="neutral">{evt.type}</Badge>
                    <span className="font-label text-label-sm text-slate-gray">
                      {new Date(evt.startAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="font-body text-body-lg font-medium text-ink-black">{evt.title}</h2>
                  {evt.shortDescription ? (
                    <p className="font-label text-label-sm text-slate-gray line-clamp-2">
                      {evt.shortDescription}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="px-s24 py-s16 border-t border-hairline flex items-center justify-between">
                <span className="font-label text-label-sm text-ash-gray truncate">
                  {evt.organizationName}
                </span>
                <Link
                  href={`/event/${evt.slug}`}
                  className="font-body text-body-md text-ink-black hover:underline shrink-0"
                >
                  View event →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
