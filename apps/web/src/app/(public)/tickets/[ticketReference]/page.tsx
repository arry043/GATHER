'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Download } from 'lucide-react';
import type { DigitalTicketDto } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, apiFetch } from '@/lib/api-client';
import { getPublicEnv } from '@/lib/env';
import { cn } from '@/lib/utils';

function TicketViewerContent() {
  const params = useParams<{ ticketReference: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [ticket, setTicket] = React.useState<DigitalTicketDto | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!token) {
      setError('A valid ticket access token is required to view this pass.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function load() {
      try {
        const res = await apiFetch<{ ticket: DigitalTicketDto }>(
          `/public/tickets/${encodeURIComponent(params.ticketReference)}?token=${encodeURIComponent(token)}`,
        );
        if (!cancelled) setTicket(res.ticket);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load digital ticket.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [params.ticketReference, token]);

  if (loading) {
    return <Skeleton className="h-96 w-full max-w-2xl mx-auto" />;
  }

  if (!ticket || error) {
    return (
      <div className="max-w-xl mx-auto">
        <EmptyState
          title="Digital ticket unavailable"
          description={error ?? 'This ticket link is invalid or has expired.'}
          action={
            <Link
              href="/explore"
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }))}
            >
              Explore events
            </Link>
          }
        />
      </div>
    );
  }

  const { NEXT_PUBLIC_API_URL } = getPublicEnv();
  const pdfUrl = `${NEXT_PUBLIC_API_URL}/public/tickets/${encodeURIComponent(ticket.ticketReference)}/pdf?token=${encodeURIComponent(token)}`;

  return (
    <div className="max-w-2xl mx-auto">
      <Card variant="outlined" padding="xl" className="flex flex-col gap-s24">
        <div className="flex flex-wrap items-center justify-between gap-s12 pb-s16 border-b border-hairline">
          <div>
            <span className="font-label text-label-sm text-ash-gray block">
              {ticket.organizationName}
            </span>
            <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
              {ticket.eventTitle}
            </h1>
          </div>
          <Badge
            variant={
              ticket.checkedIn ? 'solid' : ticket.status === 'CANCELLED' ? 'accent' : 'neutral'
            }
          >
            {ticket.checkedIn ? 'Checked in' : ticket.status}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-s24 items-center">
          <div className="sm:col-span-7 flex flex-col gap-s16">
            <div>
              <span className="font-label text-label-sm text-slate-gray block">Attendee</span>
              <span className="font-body text-body-lg font-medium text-ink-black">
                {ticket.participantName ?? 'Attendee'}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-slate-gray block">Pass</span>
              <span className="font-body text-body-md text-ink-black">
                {ticket.ticketName} × {ticket.quantity}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-slate-gray block">
                Date &amp; Time
              </span>
              <span className="font-label text-label-sm text-ink-black">
                {new Date(ticket.eventStartAt).toLocaleString()} ({ticket.eventTimezone})
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-slate-gray block">Location</span>
              <span className="font-label text-label-sm text-ink-black">
                {ticket.venueSummary ?? ticket.onlinePlatform ?? 'See event page'}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-slate-gray block">
                Ticket Reference
              </span>
              <span className="font-mono text-mono-sm text-ink-black tabular-nums">
                {ticket.ticketReference}
              </span>
            </div>
          </div>

          <div className="sm:col-span-5 flex flex-col items-center gap-s12">
            <div className="rounded-xl border border-hairline bg-paper-white p-s12">
              <img
                src={ticket.qrDataUrl}
                alt={`QR code for ${ticket.ticketReference}`}
                className="w-44 h-44"
              />
            </div>
            <span className="font-label text-label-sm text-slate-gray text-center">
              Present this QR code at venue check-in
            </span>
          </div>
        </div>

        <div className="pt-s16 border-t border-hairline flex flex-wrap items-center justify-between gap-s12">
          <Link
            href={`/event/${ticket.eventSlug}`}
            className={cn(buttonVariants({ variant: 'outline', size: 'md' }))}
          >
            Event page
          </Link>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PDF ticket</span>
          </a>
        </div>
      </Card>
    </div>
  );
}

export default function PublicTicketPage() {
  return (
    <div className="max-w-container mx-auto px-s16 sm:px-s32 py-s40 sm:py-s64">
      <React.Suspense fallback={<Skeleton className="h-96 w-full max-w-2xl mx-auto" />}>
        <TicketViewerContent />
      </React.Suspense>
    </div>
  );
}
