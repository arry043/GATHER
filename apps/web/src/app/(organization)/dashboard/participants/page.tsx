'use client';

import * as React from 'react';
import { Download, Search, Users } from 'lucide-react';
import type { EventDto, ParticipantDetailDto, ParticipantListItemDto } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { getPublicEnv } from '@/lib/env';

interface ParticipantsResponse {
  items: ParticipantListItemDto[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export default function DashboardParticipantsPage() {
  const { pushToast } = useToast();
  const [items, setItems] = React.useState<ParticipantListItemDto[]>([]);
  const [events, setEvents] = React.useState<EventDto[]>([]);
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [totalPages, setTotalPages] = React.useState(1);
  const [total, setTotal] = React.useState(0);

  const [search, setSearch] = React.useState('');
  const [eventId, setEventId] = React.useState('');
  const [status, setStatus] = React.useState('');
  const [checkedIn, setCheckedIn] = React.useState('');
  const [dateFrom, setDateFrom] = React.useState('');
  const [dateTo, setDateTo] = React.useState('');
  const [sortBy, setSortBy] = React.useState('submittedAt');
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');

  const [loading, setLoading] = React.useState(true);
  const [detail, setDetail] = React.useState<ParticipantDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState('');
  const [cancelling, setCancelling] = React.useState(false);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  React.useEffect(() => {
    void apiFetch<{ items: EventDto[] }>('/events?limit=50')
      .then((res) => setEvents(res.items))
      .catch(() => undefined);
  }, []);

  const buildQueryString = React.useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sortBy,
      sortOrder,
    });
    if (search.trim()) params.set('search', search.trim());
    if (eventId) params.set('eventId', eventId);
    if (status) params.set('status', status);
    if (checkedIn) params.set('checkedIn', checkedIn);
    if (dateFrom) params.set('dateFrom', `${dateFrom}T00:00:00.000Z`);
    if (dateTo) params.set('dateTo', `${dateTo}T23:59:59.999Z`);
    return params.toString();
  }, [page, limit, sortBy, sortOrder, search, eventId, status, checkedIn, dateFrom, dateTo]);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await apiFetch<ParticipantsResponse>(`/participants?${buildQueryString()}`);
        if (cancelled) return;
        setItems(res.items);
        setTotalPages(res.meta.totalPages);
        setTotal(res.meta.total);
      } catch (err) {
        if (!cancelled) {
          pushToast({
            title: 'Failed to load participants',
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
  }, [buildQueryString, pushToast, reloadNonce]);

  async function openDetail(id: string) {
    setDetailLoading(true);
    try {
      const res = await apiFetch<{ participant: ParticipantDetailDto }>(`/participants/${id}`);
      setDetail(res.participant);
    } catch (err) {
      pushToast({
        title: 'Unable to load participant',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        tone: 'accent',
      });
    } finally {
      setDetailLoading(false);
    }
  }

  function handleExportCsv() {
    const { NEXT_PUBLIC_API_URL } = getPublicEnv();
    const url = `${NEXT_PUBLIC_API_URL}/participants/export?${buildQueryString()}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleCancelRegistration() {
    if (!detail) return;
    setCancelling(true);
    try {
      await apiFetch(`/events/${detail.eventId}/registrations/${detail.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({
          reason: cancelReason.trim() || 'Cancelled by organization',
        }),
      });
      pushToast({
        title: 'Registration cancelled',
        description: `${detail.referenceCode} has been cancelled and seat capacity restored.`,
        tone: 'default',
      });
      setCancelReason('');
      setDetail(null);
      setReloadNonce((n) => n + 1);
    } catch (err) {
      pushToast({
        title: 'Failed to cancel registration',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        tone: 'accent',
      });
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
            Participants
          </h1>
          <p className="font-body text-body text-slate-gray">
            {total} total registration{total === 1 ? '' : 's'} across your organization.
          </p>
        </div>

        <Button variant="secondary" size="md" onClick={handleExportCsv}>
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export CSV</span>
        </Button>
      </div>

      {/* Filters */}
      <Card variant="outlined" padding="sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-s12">
          <div className="lg:col-span-2">
            <Input
              type="search"
              placeholder="Search name, email, phone, or ID…"
              aria-label="Search participants"
              leadingIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            aria-label="Filter by event"
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>

          <Select
            aria-label="Filter by check-in"
            value={checkedIn}
            onChange={(e) => {
              setCheckedIn(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All attendance</option>
            <option value="true">Checked in</option>
            <option value="false">Not checked in</option>
          </Select>

          <Select
            aria-label="Sort participants"
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':') as [string, 'asc' | 'desc'];
              setSortBy(field);
              setSortOrder(order);
              setPage(1);
            }}
          >
            <option value="submittedAt:desc">Newest first</option>
            <option value="submittedAt:asc">Oldest first</option>
            <option value="participantName:asc">Name (A–Z)</option>
            <option value="participantEmail:asc">Email (A–Z)</option>
          </Select>
        </div>

        <div className="mt-s12 pt-s12 border-t border-hairline grid grid-cols-1 sm:grid-cols-3 gap-s12 items-end">
          <FormField label="Registered from" htmlFor="filter-date-from">
            <Input
              id="filter-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </FormField>
          <FormField label="Registered to" htmlFor="filter-date-to">
            <Input
              id="filter-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </FormField>
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setEventId('');
                setStatus('');
                setCheckedIn('');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
            >
              Reset filters
            </Button>
          </div>
        </div>
      </Card>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No participants found"
          description="Registrations matching your current search and filters will appear here."
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Registration ID</TableHead>
                <TableHead>Participant</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Ticket</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() => openDetail(row.id)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono text-mono-sm text-slate-gray tabular-nums">
                    {row.referenceCode}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-ink-black">
                      {row.participantName ?? 'Attendee'}
                    </p>
                    <p className="font-label text-label-sm text-slate-gray">
                      {row.participantEmail ?? row.participantPhone ?? '—'}
                    </p>
                  </TableCell>
                  <TableCell className="text-slate-gray">{row.eventTitle}</TableCell>
                  <TableCell className="font-label text-label-sm">
                    {row.ticketName} × {row.quantity}
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.status === 'CONFIRMED' ? 'neutral' : 'accent'}>
                      {row.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.checkedIn ? 'solid' : 'outline'}>
                      {row.checkedIn ? 'Checked in' : 'Pending'}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-label text-label-sm text-slate-gray tabular-nums">
                    {new Date(row.submittedAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-s12">
            <div className="w-36">
              <Select
                aria-label="Rows per page"
                value={String(limit)}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value="10">10 per page</option>
                <option value="20">20 per page</option>
                <option value="50">50 per page</option>
              </Select>
            </div>

            {totalPages > 1 ? (
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
            ) : null}
          </div>
        </>
      )}

      <Dialog
        open={detail !== null || detailLoading}
        onClose={() => setDetail(null)}
        title={detail?.participantName ?? 'Participant details'}
        description={detail ? `${detail.referenceCode} · ${detail.eventTitle}` : undefined}
      >
        {detailLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : detail ? (
          <div className="flex flex-col gap-s16">
            <div className="grid grid-cols-2 gap-s12 rounded-xl bg-fog-white border border-hairline p-s16 font-label text-label-sm">
              <div>
                <span className="text-slate-gray block">Email</span>
                <span className="text-ink-black">{detail.participantEmail ?? '—'}</span>
              </div>
              <div>
                <span className="text-slate-gray block">Phone</span>
                <span className="text-ink-black">{detail.participantPhone ?? '—'}</span>
              </div>
              <div>
                <span className="text-slate-gray block">Ticket</span>
                <span className="text-ink-black">
                  {detail.ticketName} × {detail.quantity}
                </span>
              </div>
              <div>
                <span className="text-slate-gray block">Status</span>
                <span className="text-ink-black">
                  {detail.status} {detail.checkedIn ? '· Checked in' : ''}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-s8">
              <h3 className="font-label text-label-sm font-medium text-ink-black">
                Submitted form responses
              </h3>
              <div className="divide-y divide-hairline rounded-xl border border-hairline">
                {detail.responses.map((resp) => (
                  <div key={resp.id} className="px-s16 py-s12 flex justify-between gap-s12">
                    <span className="font-label text-label-sm text-slate-gray">
                      {resp.fieldLabel}
                    </span>
                    <span className="font-label text-label-sm text-ink-black text-right break-all">
                      {Array.isArray(resp.value)
                        ? resp.value.join(', ')
                        : resp.value === null || resp.value === undefined
                          ? '—'
                          : String(resp.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {detail.status === 'CONFIRMED' ? (
              <div className="pt-s12 border-t border-hairline flex flex-col gap-s12">
                <FormField label="Cancellation reason (optional)" htmlFor="cancel-reg-reason">
                  <Input
                    id="cancel-reg-reason"
                    placeholder="e.g., Requested by attendee"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                  />
                </FormField>
                <div className="flex justify-end">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={cancelling}
                    onClick={() => void handleCancelRegistration()}
                  >
                    {cancelling ? 'Cancelling…' : 'Cancel registration'}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
