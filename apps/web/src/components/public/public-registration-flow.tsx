'use client';

import * as React from 'react';
import { CheckCircle2, Share2 } from 'lucide-react';
import {
  joinWaitlistSchema,
  validateFormSubmission,
  type EventCapacitySummaryDto,
  type EventDto,
  type FormResponseValue,
  type RegistrationConfirmationDto,
  type RegistrationFormDto,
  type TicketCategoryDto,
} from '@gather/shared';
import { DynamicFormRenderer } from '@/components/forms/dynamic-form-renderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export interface PublicRegistrationFlowProps {
  event: EventDto;
  tickets: TicketCategoryDto[];
  capacitySummary: EventCapacitySummaryDto;
  form: RegistrationFormDto;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `gth-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function PublicRegistrationFlow({
  event,
  tickets: initialTickets,
  capacitySummary: initialSummary,
  form,
}: PublicRegistrationFlowProps) {
  const { pushToast } = useToast();
  const [tickets, setTickets] = React.useState(initialTickets);
  const [summary, setSummary] = React.useState(initialSummary);
  const [selectedTicketId, setSelectedTicketId] = React.useState<string | null>(
    initialTickets.find((t) => t.availabilityState === 'OPEN')?.id ?? null,
  );
  const [quantity, setQuantity] = React.useState(1);
  const [values, setValues] = React.useState<Record<string, FormResponseValue>>({});
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState<RegistrationConfirmationDto | null>(null);
  const [idempotencyKey, setIdempotencyKey] = React.useState<string>(() =>
    generateIdempotencyKey(),
  );
  const [waitlistName, setWaitlistName] = React.useState('');
  const [waitlistEmail, setWaitlistEmail] = React.useState('');
  const [waitlistJoined, setWaitlistJoined] = React.useState(false);

  async function handleShareLink() {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    if (navigator.clipboard && shareUrl) {
      await navigator.clipboard.writeText(shareUrl);
      pushToast({ title: 'Event link copied to clipboard' });
    }
  }

  async function handleJoinWaitlist(e: React.FormEvent) {
    e.preventDefault();
    const parsed = joinWaitlistSchema.safeParse({
      fullName: waitlistName,
      email: waitlistEmail,
    });
    if (!parsed.success) {
      pushToast({
        title: 'Invalid waitlist details',
        description: parsed.error.issues[0]?.message ?? 'Check name and email.',
        tone: 'accent',
      });
      return;
    }
    try {
      await apiFetch(`/public/events/${event.slug}/waitlist`, {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setWaitlistJoined(true);
      pushToast({ title: 'Added to waitlist' });
    } catch (err) {
      pushToast({
        title: 'Waitlist error',
        description: err instanceof ApiError ? err.message : 'Unable to join waitlist.',
        tone: 'accent',
      });
    }
  }

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) ?? null;
  const canRegister =
    summary.registrationAvailability === 'OPEN' ||
    summary.registrationAvailability === 'CLOSING_SOON';

  async function refreshTickets() {
    try {
      const res = await apiFetch<{
        tickets: TicketCategoryDto[];
        capacitySummary: EventCapacitySummaryDto;
      }>(`/public/events/${event.slug}/tickets`);
      setTickets(res.tickets);
      setSummary(res.capacitySummary);
    } catch {
      // Non-fatal refresh error
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    if (!selectedTicketId) {
      setSubmitError('Please select an available ticket category.');
      return;
    }

    const validation = validateFormSubmission(form.fields, values);
    if (!validation.valid) {
      const mapped: Record<string, string> = {};
      for (const err of validation.errors) {
        mapped[err.fieldId] = err.message;
      }
      setFieldErrors(mapped);
      setSubmitError(validation.errors[0]?.message ?? 'Please check the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ confirmation: RegistrationConfirmationDto }>(
        `/public/events/${event.slug}/register`,
        {
          method: 'POST',
          body: JSON.stringify({
            ticketCategoryId: selectedTicketId,
            quantity,
            idempotencyKey,
            responses: validation.normalized,
          }),
        },
      );
      setConfirmation(res.confirmation);
      await refreshTickets();
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        if (err.errors) {
          const mapped: Record<string, string> = {};
          for (const item of err.errors) {
            mapped[item.field] = item.message;
          }
          setFieldErrors(mapped);
        }
      } else {
        setSubmitError('Unable to complete registration. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <section id="register" className="w-full bg-fog-white py-s64 sm:py-s80">
        <div className="max-w-2xl mx-auto px-s16 sm:px-s32">
          <Card variant="outlined" padding="xl" className="flex flex-col gap-s20">
            <div className="flex items-center gap-s12 text-ink-black">
              <CheckCircle2 className="h-6 w-6 text-sienna-brown shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm font-medium text-sienna-brown">
                Registration confirmed
              </span>
            </div>

            <h2 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
              You’re registered for {confirmation.eventTitle}
            </h2>

            <div className="rounded-xl bg-fog-white border border-hairline p-s20 flex flex-col gap-s12">
              <div className="flex items-center justify-between gap-s12">
                <span className="font-label text-label-sm text-slate-gray">Reference ID</span>
                <span className="font-mono text-body-md font-medium text-ink-black tabular-nums">
                  {confirmation.referenceCode}
                </span>
              </div>
              <div className="flex items-center justify-between gap-s12">
                <span className="font-label text-label-sm text-slate-gray">Ticket</span>
                <span className="font-label text-label-sm text-ink-black">
                  {confirmation.ticketName} × {confirmation.quantity}
                </span>
              </div>
              {confirmation.participantEmail ? (
                <div className="flex items-center justify-between gap-s12">
                  <span className="font-label text-label-sm text-slate-gray">
                    Confirmation sent
                  </span>
                  <span className="font-label text-label-sm text-ink-black">
                    {confirmation.participantEmail}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-s12">
              {confirmation.ticketReference && confirmation.ticketAccessToken ? (
                <a
                  href={`/tickets/${encodeURIComponent(confirmation.ticketReference)}?token=${encodeURIComponent(confirmation.ticketAccessToken)}`}
                  className="inline-flex items-center justify-center rounded-full bg-ink-black text-paper-white px-s20 py-s8 font-body text-body-md hover:opacity-90"
                >
                  View &amp; download digital ticket →
                </a>
              ) : null}
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setConfirmation(null);
                  setValues({});
                  setIdempotencyKey(generateIdempotencyKey());
                }}
              >
                Register another attendee
              </Button>
            </div>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section id="register" className="w-full bg-fog-white py-s64 sm:py-s80">
      <div id="tickets" className="max-w-container mx-auto px-s16 sm:px-s32 flex flex-col gap-s32">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
          <div className="max-w-xl">
            <span className="font-label text-label-sm text-ash-gray block mb-s8">Registration</span>
            <h2 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s8">
              Select your pass
            </h2>
            <p className="font-body text-body text-slate-gray">
              All passes are free. Capacity is enforced in real time.
            </p>
          </div>
          <div className="flex items-center gap-s12">
            <Button variant="outline" size="sm" onClick={handleShareLink}>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </Button>
            <Badge variant={canRegister ? 'solid' : 'accent'}>
              {summary.registrationAvailability.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        {!canRegister ? (
          <Card variant="accent" padding="lg" className="flex flex-col gap-s16">
            <p className="font-body text-body-md text-sienna-brown">
              {summary.registrationAvailability === 'SOLD_OUT'
                ? 'This event has reached capacity and is currently sold out.'
                : summary.registrationAvailability === 'UPCOMING'
                  ? 'Registration has not opened yet. Please check back closer to the opening date.'
                  : summary.registrationAvailability === 'COMPLETED'
                    ? 'This event has concluded and is no longer accepting registrations.'
                    : 'Registration is currently closed for this event.'}
            </p>
            {summary.registrationAvailability === 'SOLD_OUT' ? (
              waitlistJoined ? (
                <p className="font-label text-label-sm font-medium text-sienna-brown">
                  You are on the waitlist. We will notify {waitlistEmail} if a seat opens.
                </p>
              ) : (
                <form
                  onSubmit={handleJoinWaitlist}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-s12"
                >
                  <Input
                    placeholder="Full name"
                    value={waitlistName}
                    onChange={(e) => setWaitlistName(e.target.value)}
                    required
                  />
                  <Input
                    type="email"
                    placeholder="Email address"
                    value={waitlistEmail}
                    onChange={(e) => setWaitlistEmail(e.target.value)}
                    required
                  />
                  <Button type="submit" variant="primary" size="md">
                    Join waitlist
                  </Button>
                </form>
              )
            ) : null}
          </Card>
        ) : null}

        {tickets.length === 0 ? (
          <Card variant="outlined" padding="lg">
            <p className="font-body text-body-md text-slate-gray">
              Ticket tiers have not been published for this event yet.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-s24 items-stretch">
            {tickets.map((ticket) => {
              const isSelected = ticket.id === selectedTicketId;
              const isOpen = ticket.availabilityState === 'OPEN' && canRegister;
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
                  className={cn(
                    'flex flex-col justify-between gap-s20 h-full transition-all duration-state-change',
                    isSelected ? 'border-2 border-ink-black' : '',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-s8 mb-s8">
                      <h3 className="font-body text-body-lg font-medium text-ink-black">
                        {ticket.name}
                      </h3>
                      <Badge
                        variant={ticket.availabilityState === 'SOLD_OUT' ? 'accent' : 'neutral'}
                      >
                        {ticket.kind}
                      </Badge>
                    </div>
                    {ticket.description ? (
                      <p className="font-body text-body-md text-slate-gray mb-s16">
                        {ticket.description}
                      </p>
                    ) : null}
                    <div className="w-full h-2 rounded-full bg-mist-gray overflow-hidden mb-s8">
                      <div
                        className={cn(
                          'h-full',
                          ticket.availabilityState === 'SOLD_OUT'
                            ? 'bg-sienna-brown'
                            : 'bg-ink-black',
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p
                      className={cn(
                        'font-label text-label-sm tabular-nums',
                        ticket.availabilityState === 'SOLD_OUT'
                          ? 'text-sienna-brown'
                          : 'text-slate-gray',
                      )}
                    >
                      {ticket.availabilityState === 'SOLD_OUT'
                        ? 'Sold out'
                        : ticket.availabilityState === 'UPCOMING'
                          ? 'Upcoming'
                          : ticket.availabilityState === 'CLOSED'
                            ? 'Closed'
                            : `${ticket.quantityRemaining} seats remaining of ${ticket.quantityTotal}`}
                    </p>
                  </div>

                  <Button
                    variant={isSelected ? 'primary' : 'secondary'}
                    size="lg"
                    disabled={!isOpen}
                    onClick={() => {
                      setSelectedTicketId(ticket.id);
                      setQuantity(1);
                    }}
                    className="w-full"
                  >
                    {!isOpen
                      ? ticket.availabilityState === 'SOLD_OUT'
                        ? 'Sold out'
                        : 'Unavailable'
                      : isSelected
                        ? `Selected: ${ticket.name}`
                        : `Select ${ticket.name}`}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}

        {canRegister && selectedTicket && selectedTicket.availabilityState === 'OPEN' ? (
          <Card variant="outlined" padding="xl" className="max-w-2xl">
            <form onSubmit={handleSubmit} className="flex flex-col gap-s20" noValidate>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-s12 pb-s16 border-b border-hairline">
                <div>
                  <h3 className="font-heading text-heading-mobile text-ink-black">{form.title}</h3>
                  <p className="font-label text-label-sm text-slate-gray">
                    {selectedTicket.name} ·{' '}
                    {form.description ?? 'Fields marked with * are required.'}
                  </p>
                </div>

                {selectedTicket.maxPerOrder > 1 ? (
                  <div className="w-32">
                    <Select
                      aria-label="Ticket quantity"
                      value={String(quantity)}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                    >
                      {Array.from(
                        {
                          length: Math.min(
                            selectedTicket.maxPerOrder,
                            selectedTicket.quantityRemaining,
                          ),
                        },
                        (_, i) => i + 1,
                      ).map((q) => (
                        <option key={q} value={q}>
                          {q} {q === 1 ? 'ticket' : 'tickets'}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}
              </div>

              {submitError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-blush-peach px-s16 py-s12 font-label text-label-sm text-sienna-brown"
                >
                  {submitError}
                </div>
              ) : null}

              <DynamicFormRenderer
                fields={form.fields}
                values={values}
                errors={fieldErrors}
                eventSlug={event.slug}
                onChange={(fieldId, val) => setValues((prev) => ({ ...prev, [fieldId]: val }))}
              />

              <div className="pt-s8">
                <Button type="submit" variant="primary" size="lg" isLoading={submitting}>
                  Complete registration
                </Button>
              </div>
            </form>
          </Card>
        ) : null}
      </div>
    </section>
  );
}
