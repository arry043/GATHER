'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Plus, Ticket, Trash2 } from 'lucide-react';
import type { EventCapacitySummaryDto, EventDto, TicketCategoryDto } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';

interface TicketsResponse {
  tickets: TicketCategoryDto[];
  capacitySummary: EventCapacitySummaryDto;
}

export default function EventTicketsPage() {
  const params = useParams<{ eventId: string }>();
  const { pushToast } = useToast();

  const [event, setEvent] = React.useState<EventDto | null>(null);
  const [tickets, setTickets] = React.useState<TicketCategoryDto[]>([]);
  const [summary, setSummary] = React.useState<EventCapacitySummaryDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [maxCapacityInput, setMaxCapacityInput] = React.useState('');

  // Create/Edit modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingTicket, setEditingTicket] = React.useState<TicketCategoryDto | null>(null);
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [quantityTotal, setQuantityTotal] = React.useState('100');
  const [maxPerOrder, setMaxPerOrder] = React.useState('1');
  const [startLocal, setStartLocal] = React.useState('');
  const [endLocal, setEndLocal] = React.useState('');
  const [isActive, setIsActive] = React.useState(true);

  const applyTicketsData = React.useCallback((res: TicketsResponse) => {
    setTickets(res.tickets);
    setSummary(res.capacitySummary);
    setMaxCapacityInput(
      res.capacitySummary.maxCapacity !== null ? String(res.capacitySummary.maxCapacity) : '',
    );
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [evtRes, tktRes] = await Promise.all([
          apiFetch<{ event: EventDto }>(`/events/${params.eventId}`),
          apiFetch<TicketsResponse>(`/events/${params.eventId}/tickets`),
        ]);
        if (cancelled) return;
        setEvent(evtRes.event);
        applyTicketsData(tktRes);
      } catch (err) {
        pushToast({
          title: 'Failed to load tickets',
          description: err instanceof ApiError ? err.message : 'Please try again.',
          tone: 'accent',
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [params.eventId, applyTicketsData, pushToast]);

  function openCreateModal() {
    setEditingTicket(null);
    setName('');
    setDescription('');
    setQuantityTotal('100');
    setMaxPerOrder('1');
    setStartLocal('');
    setEndLocal('');
    setIsActive(true);
    setModalOpen(true);
  }

  function openEditModal(ticket: TicketCategoryDto) {
    setEditingTicket(ticket);
    setName(ticket.name);
    setDescription(ticket.description ?? '');
    setQuantityTotal(String(ticket.quantityTotal));
    setMaxPerOrder(String(ticket.maxPerOrder));
    setStartLocal(ticket.registrationStartAt ? ticket.registrationStartAt.slice(0, 16) : '');
    setEndLocal(ticket.registrationEndAt ? ticket.registrationEndAt.slice(0, 16) : '');
    setIsActive(ticket.isActive);
    setModalOpen(true);
  }

  async function handleSaveTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setSaving(true);

    const payload = {
      name,
      description: description || null,
      kind: 'FREE' as const,
      quantityTotal: Number(quantityTotal),
      maxPerOrder: Number(maxPerOrder),
      registrationStartAt: startLocal ? new Date(startLocal).toISOString() : null,
      registrationEndAt: endLocal ? new Date(endLocal).toISOString() : null,
      isActive,
    };

    try {
      const res = editingTicket
        ? await apiFetch<TicketsResponse>(`/events/${event.id}/tickets/${editingTicket.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch<TicketsResponse>(`/events/${event.id}/tickets`, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      applyTicketsData(res);
      setModalOpen(false);
      pushToast({ title: editingTicket ? 'Ticket updated' : 'Ticket created' });
    } catch (err) {
      pushToast({
        title: 'Unable to save ticket',
        description: err instanceof ApiError ? err.message : 'Check ticket fields.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteTicket(ticketId: string) {
    if (!event) return;
    setSaving(true);
    try {
      const res = await apiFetch<TicketsResponse>(`/events/${event.id}/tickets/${ticketId}`, {
        method: 'DELETE',
      });
      applyTicketsData(res);
      pushToast({ title: 'Ticket removed' });
    } catch (err) {
      pushToast({
        title: 'Cannot remove ticket',
        description: err instanceof ApiError ? err.message : 'Please deactivate instead.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEventCapacity(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setSaving(true);
    try {
      const parsed = maxCapacityInput.trim() ? Number(maxCapacityInput.trim()) : null;
      const res = await apiFetch<TicketsResponse>(`/events/${event.id}/capacity`, {
        method: 'PATCH',
        body: JSON.stringify({ maxCapacity: parsed }),
      });
      applyTicketsData(res);
      pushToast({ title: 'Event capacity updated' });
    } catch (err) {
      pushToast({
        title: 'Capacity update failed',
        description: err instanceof ApiError ? err.message : 'Invalid capacity.',
        tone: 'accent',
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !event || !summary) {
    return (
      <div className="flex flex-col gap-s24">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-s16">
        <div>
          <Link
            href={`/dashboard/events/${event.id}`}
            className="inline-flex items-center gap-s4 font-label text-label-sm text-slate-gray hover:text-ink-black mb-s8"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to {event.title}</span>
          </Link>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
            Tickets &amp; Capacity
          </h1>
        </div>

        <Button variant="primary" size="md" onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add ticket tier</span>
        </Button>
      </div>

      {/* Authoritative Capacity Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-s20">
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Registered</span>
          <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
            {summary.totalRegistered}
          </p>
        </Card>
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Event Cap</span>
          <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
            {summary.maxCapacity ?? 'Unlimited'}
          </p>
        </Card>
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Remaining</span>
          <p className="mt-s8 font-subheading text-heading-sm text-ink-black tabular-nums">
            {summary.remainingEventCapacity ?? '—'}
          </p>
        </Card>
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Availability</span>
          <div className="mt-s8">
            <Badge variant={summary.registrationAvailability === 'OPEN' ? 'solid' : 'accent'}>
              {summary.registrationAvailability}
            </Badge>
          </div>
        </Card>
      </div>

      {/* Event Max Capacity Form */}
      <Card variant="outlined" padding="lg">
        <form
          onSubmit={handleSaveEventCapacity}
          className="flex flex-col sm:flex-row sm:items-end gap-s16 justify-between"
        >
          <FormField
            label="Maximum event registration limit"
            htmlFor="evt-max-cap"
            hint="Leave blank to allow registrations up to the sum of ticket category capacities."
            className="flex-1 max-w-md"
          >
            <Input
              id="evt-max-cap"
              type="number"
              min={1}
              placeholder="Unlimited"
              value={maxCapacityInput}
              onChange={(e) => setMaxCapacityInput(e.target.value)}
            />
          </FormField>
          <Button type="submit" variant="secondary" size="md" isLoading={saving}>
            Save event limit
          </Button>
        </form>
      </Card>

      {/* Ticket Categories Grid */}
      {tickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-5 w-5" />}
          title="No ticket tiers configured"
          description="Create at least one free ticket tier so participants can register on the public event page."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              Add ticket tier
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-s20">
          {tickets.map((ticket) => {
            const pct =
              ticket.quantityTotal > 0
                ? Math.min(
                    100,
                    Math.round((ticket.quantityRegistered / ticket.quantityTotal) * 100),
                  )
                : 0;
            return (
              <Card
                key={ticket.id}
                variant="outlined"
                padding="lg"
                className="flex flex-col justify-between gap-s16"
              >
                <div className="flex flex-col gap-s12">
                  <div className="flex items-center justify-between gap-s8">
                    <h2 className="font-body text-body-lg font-medium text-ink-black">
                      {ticket.name}
                    </h2>
                    <Badge
                      variant={
                        ticket.availabilityState === 'SOLD_OUT'
                          ? 'accent'
                          : ticket.availabilityState === 'OPEN'
                            ? 'neutral'
                            : 'outline'
                      }
                    >
                      {ticket.availabilityState}
                    </Badge>
                  </div>

                  {ticket.description ? (
                    <p className="font-label text-label-sm text-slate-gray">{ticket.description}</p>
                  ) : null}

                  <div>
                    <div className="w-full h-2 rounded-full bg-mist-gray overflow-hidden mb-s8">
                      <div
                        className="h-full bg-ink-black transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="font-label text-label-sm text-slate-gray tabular-nums">
                      {ticket.quantityRegistered} / {ticket.quantityTotal} registered ·{' '}
                      {ticket.quantityRemaining} remaining
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-s12 border-t border-hairline">
                  <Button variant="outline" size="sm" onClick={() => openEditModal(ticket)}>
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${ticket.name}`}
                    className="text-sienna-brown hover:bg-blush-peach"
                    onClick={() => handleDeleteTicket(ticket.id)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTicket ? 'Edit ticket category' : 'Add free ticket category'}
      >
        <form onSubmit={handleSaveTicket} className="flex flex-col gap-s16">
          <FormField label="Ticket name" htmlFor="tkt-name" required>
            <Input
              id="tkt-name"
              placeholder="General Pass"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </FormField>

          <FormField label="Description" htmlFor="tkt-desc">
            <Textarea
              id="tkt-desc"
              rows={2}
              placeholder="Full access to all sessions and expo hall."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-s12">
            <FormField label="Total quantity" htmlFor="tkt-qty" required>
              <Input
                id="tkt-qty"
                type="number"
                min={1}
                value={quantityTotal}
                onChange={(e) => setQuantityTotal(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Max per order" htmlFor="tkt-max">
              <Input
                id="tkt-max"
                type="number"
                min={1}
                max={20}
                value={maxPerOrder}
                onChange={(e) => setMaxPerOrder(e.target.value)}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-s12">
            <FormField label="Sales start (optional)" htmlFor="tkt-start">
              <Input
                id="tkt-start"
                type="datetime-local"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
              />
            </FormField>
            <FormField label="Sales end (optional)" htmlFor="tkt-end">
              <Input
                id="tkt-end"
                type="datetime-local"
                value={endLocal}
                onChange={(e) => setEndLocal(e.target.value)}
              />
            </FormField>
          </div>

          <Checkbox
            label="Ticket tier is active"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />

          <div className="flex justify-end gap-s12 pt-s8">
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={saving}>
              {editingTicket ? 'Save changes' : 'Create ticket'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
