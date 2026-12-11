'use client';

import * as React from 'react';
import Link from 'next/link';
import { Calendar, ExternalLink, Plus, Search } from 'lucide-react';
import type { EventDto, EventStatus, EventType } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

interface EventsListResponse {
  items: EventDto[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function getStatusBadgeVariant(status: EventStatus) {
  if (status === 'PUBLISHED') return 'solid';
  if (status === 'CANCELLED') return 'accent';
  return 'neutral';
}

export default function DashboardEventsPage() {
  const { pushToast } = useToast();
  const [items, setItems] = React.useState<EventDto[]>([]);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<string>('');
  const [typeFilter, setTypeFilter] = React.useState<string>('');
  const [loading, setLoading] = React.useState(true);
  const [cancelTarget, setCancelTarget] = React.useState<EventDto | null>(null);
  const [cancelReason, setCancelReason] = React.useState('');
  const [actionLoading, setActionLoading] = React.useState(false);

  const loadEvents = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '9',
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('type', typeFilter);

      const res = await apiFetch<EventsListResponse>(`/events?${params.toString()}`);
      setItems(res.items);
      setTotalPages(res.meta.totalPages);
    } catch (err) {
      pushToast({
        title: 'Failed to load events',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        tone: 'accent',
      });
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter, pushToast]);

  React.useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  async function handlePublishToggle(event: EventDto) {
    setActionLoading(true);
    try {
      const endpoint =
        event.status === 'PUBLISHED'
          ? `/events/${event.id}/unpublish`
          : `/events/${event.id}/publish`;
      await apiFetch(endpoint, { method: 'POST' });
      pushToast({
        title: event.status === 'PUBLISHED' ? 'Event returned to draft' : 'Event published',
      });
      await loadEvents();
    } catch (err) {
      pushToast({
        title: 'Status update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update event status.',
        tone: 'accent',
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setActionLoading(true);
    try {
      await apiFetch(`/events/${cancelTarget.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason || undefined }),
      });
      pushToast({
        title: 'Event cancelled',
        description: `${cancelTarget.title} has been cancelled.`,
        tone: 'accent',
      });
      setCancelTarget(null);
      setCancelReason('');
      await loadEvents();
    } catch (err) {
      pushToast({
        title: 'Cancellation failed',
        description: err instanceof ApiError ? err.message : 'Unable to cancel event.',
        tone: 'accent',
      });
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
            Events
          </h1>
          <p className="font-body text-body text-slate-gray">
            Create, configure, and publish your organization’s events.
          </p>
        </div>
        <Link
          href="/dashboard/events/new"
          className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create event</span>
        </Link>
      </div>

      {/* Search & Filters */}
      <Card variant="outlined" padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-s12">
          <div className="sm:col-span-6">
            <Input
              type="search"
              placeholder="Search events by title or description…"
              aria-label="Search events"
              leadingIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by event type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as EventType | '');
                setPage(1);
              }}
            >
              <option value="">All formats</option>
              <option value="OFFLINE">In-person</option>
              <option value="ONLINE">Online</option>
              <option value="HYBRID">Hybrid</option>
            </Select>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-s20">
          {[1, 2, 3].map((idx) => (
            <Card key={idx} variant="outlined" padding="lg" className="flex flex-col gap-s12">
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No events found"
          description="Create your first event to configure its details, upload media, and build its landing page."
          action={
            <Link
              href="/dashboard/events/new"
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
            >
              Create event
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-s20 items-stretch">
            {items.map((event) => (
              <Card
                key={event.id}
                variant="outlined"
                padding="none"
                className="flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="h-40 w-full bg-mist-gray border-b border-hairline overflow-hidden flex items-center justify-center">
                    {event.coverImageUrl ? (
                      <img
                        src={event.coverImageUrl}
                        alt={event.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-label text-label-sm text-ash-gray">No cover image</span>
                    )}
                  </div>

                  <div className="p-s20 flex flex-col gap-s8">
                    <div className="flex items-center justify-between gap-s8">
                      <Badge variant={getStatusBadgeVariant(event.status)}>{event.status}</Badge>
                      <Badge variant="outline">{event.type}</Badge>
                    </div>
                    <h2 className="font-body text-body-lg font-medium text-ink-black line-clamp-1">
                      {event.title}
                    </h2>
                    <p className="font-label text-label-sm text-slate-gray">
                      {new Date(event.startAt).toLocaleDateString()} · {event.timezone}
                    </p>
                    <p className="font-label text-label-sm text-ash-gray">
                      Updated {new Date(event.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="px-s20 py-s12 border-t border-hairline bg-fog-white flex flex-wrap items-center justify-between gap-s8">
                  <div className="flex items-center gap-s8">
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
                    >
                      Manage
                    </Link>
                    <Link
                      href={`/dashboard/events/${event.id}/landing-page`}
                      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                    >
                      Builder
                    </Link>
                  </div>

                  <div className="flex items-center gap-s8">
                    {event.status === 'PUBLISHED' ? (
                      <Link
                        href={`/event/${event.slug}`}
                        target="_blank"
                        aria-label={`View public page for ${event.title}`}
                        className="inline-flex items-center gap-s4 font-label text-label-sm text-ink-black hover:underline"
                      >
                        <span>View</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                    {event.status !== 'CANCELLED' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={actionLoading}
                        onClick={() => handlePublishToggle(event)}
                      >
                        {event.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </Button>
                    ) : null}
                    {event.status !== 'CANCELLED' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-sienna-brown hover:bg-blush-peach"
                        onClick={() => setCancelTarget(event)}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {totalPages > 1 ? (
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          ) : null}
        </>
      )}

      <Dialog
        open={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title="Cancel event"
        description={
          cancelTarget
            ? `Cancelling "${cancelTarget.title}" will close registration and remove it from public pages.`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setCancelTarget(null)}>
              Keep event
            </Button>
            <Button
              variant="accent"
              size="sm"
              isLoading={actionLoading}
              onClick={handleConfirmCancel}
            >
              Confirm cancellation
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-s8">
          <label htmlFor="cancel-reason" className="font-label text-label-sm font-medium">
            Cancellation reason (optional)
          </label>
          <Input
            id="cancel-reason"
            placeholder="e.g., Venue rescheduled to next quarter"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </Dialog>
    </div>
  );
}
