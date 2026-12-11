'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  createEventSchema,
  type EventDto,
  type EventType,
  type EventVisibility,
} from '@gather/shared';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export default function NewEventPage() {
  const router = useRouter();
  const { pushToast } = useToast();

  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [shortDescription, setShortDescription] = React.useState('');
  const [fullDescription, setFullDescription] = React.useState('');
  const [category, setCategory] = React.useState('Conference');
  const [type, setType] = React.useState<EventType>('OFFLINE');
  const [visibility, setVisibility] = React.useState<EventVisibility>('PUBLIC');

  const [startLocal, setStartLocal] = React.useState('2027-10-14T09:00');
  const [endLocal, setEndLocal] = React.useState('2027-10-14T17:00');
  const [timezone, setTimezone] = React.useState('America/Los_Angeles');

  const [venueName, setVenueName] = React.useState('');
  const [venueAddress, setVenueAddress] = React.useState('');
  const [venueCity, setVenueCity] = React.useState('');
  const [venueCountry, setVenueCountry] = React.useState('');

  const [onlinePlatform, setOnlinePlatform] = React.useState('');
  const [onlineUrl, setOnlineUrl] = React.useState('');
  const [onlineInstructions, setOnlineInstructions] = React.useState('');

  const [organizerName, setOrganizerName] = React.useState('');
  const [contactEmail, setContactEmail] = React.useState('');
  const [registrationOpen, setRegistrationOpen] = React.useState(true);

  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      title,
      ...(slug.trim() ? { slug: slug.trim() } : {}),
      shortDescription: shortDescription || null,
      fullDescription: fullDescription || null,
      category: category || null,
      type,
      visibility,
      venueName: venueName || null,
      venueAddress: venueAddress || null,
      venueCity: venueCity || null,
      venueCountry: venueCountry || null,
      onlinePlatform: onlinePlatform || null,
      onlineUrl: onlineUrl || null,
      onlineInstructions: onlineInstructions || null,
      startAt: new Date(startLocal).toISOString(),
      endAt: new Date(endLocal).toISOString(),
      timezone,
      organizerName: organizerName || null,
      contactEmail: contactEmail || null,
      registrationOpen,
    };

    const parsed = createEventSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the event form fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ event: EventDto }>('/events', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      pushToast({
        title: 'Event draft created',
        description: 'You can now upload media or design the landing page.',
      });
      router.push(`/dashboard/events/${res.event.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create event.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-s24 max-w-4xl">
      <div className="flex items-center justify-between gap-s16">
        <div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
            Create event
          </h1>
          <p className="font-body text-body text-slate-gray">
            Save an event draft with schedule, location, and registration settings.
          </p>
        </div>
        <Link
          href="/dashboard/events"
          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
        >
          Back to events
        </Link>
      </div>

      <Card variant="outlined" padding="lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-s24">
          {error ? (
            <div
              role="alert"
              className="rounded-lg bg-blush-peach px-s16 py-s12 font-label text-label-sm text-sienna-brown"
            >
              {error}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16">
            <FormField label="Event title" htmlFor="evt-title" required>
              <Input
                id="evt-title"
                placeholder="National Technology Summit 2027"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </FormField>

            <FormField
              label="Custom URL slug"
              htmlFor="evt-slug"
              hint="Optional; auto-generated from title if omitted."
            >
              <Input
                id="evt-slug"
                placeholder="national-tech-summit-2027"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Short summary" htmlFor="evt-short">
            <Input
              id="evt-short"
              placeholder="One-line summary for listings and social previews"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
            />
          </FormField>

          <FormField label="Full description" htmlFor="evt-full">
            <Textarea
              id="evt-full"
              rows={4}
              placeholder="Describe the event format, audience, and key highlights."
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-s16">
            <FormField label="Category" htmlFor="evt-category">
              <Input
                id="evt-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </FormField>

            <FormField label="Event format" htmlFor="evt-type">
              <Select
                id="evt-type"
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
              >
                <option value="OFFLINE">In-person</option>
                <option value="ONLINE">Online</option>
                <option value="HYBRID">Hybrid</option>
              </Select>
            </FormField>

            <FormField label="Visibility" htmlFor="evt-visibility">
              <Select
                id="evt-visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as EventVisibility)}
              >
                <option value="PUBLIC">Public directory</option>
                <option value="UNLISTED">Unlisted (link only)</option>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-s16">
            <FormField label="Start date & time" htmlFor="evt-start" required>
              <Input
                id="evt-start"
                type="datetime-local"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                required
              />
            </FormField>

            <FormField label="End date & time" htmlFor="evt-end" required>
              <Input
                id="evt-end"
                type="datetime-local"
                value={endLocal}
                onChange={(e) => setEndLocal(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Time zone" htmlFor="evt-tz" required>
              <Input
                id="evt-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                required
              />
            </FormField>
          </div>

          {type !== 'ONLINE' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16 pt-s8 border-t border-hairline">
              <FormField label="Venue name" htmlFor="evt-venue">
                <Input
                  id="evt-venue"
                  placeholder="Moscone West"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                />
              </FormField>
              <FormField label="Street address" htmlFor="evt-address">
                <Input
                  id="evt-address"
                  placeholder="800 Howard St"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                />
              </FormField>
              <FormField label="City" htmlFor="evt-city">
                <Input
                  id="evt-city"
                  placeholder="San Francisco"
                  value={venueCity}
                  onChange={(e) => setVenueCity(e.target.value)}
                />
              </FormField>
              <FormField label="Country" htmlFor="evt-country">
                <Input
                  id="evt-country"
                  placeholder="United States"
                  value={venueCountry}
                  onChange={(e) => setVenueCountry(e.target.value)}
                />
              </FormField>
            </div>
          ) : null}

          {type !== 'OFFLINE' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16 pt-s8 border-t border-hairline">
              <FormField label="Online platform" htmlFor="evt-platform">
                <Input
                  id="evt-platform"
                  placeholder="Zoom / YouTube Live"
                  value={onlinePlatform}
                  onChange={(e) => setOnlinePlatform(e.target.value)}
                />
              </FormField>
              <FormField label="Stream or meeting URL" htmlFor="evt-online-url">
                <Input
                  id="evt-online-url"
                  type="url"
                  placeholder="https://zoom.us/j/..."
                  value={onlineUrl}
                  onChange={(e) => setOnlineUrl(e.target.value)}
                />
              </FormField>
              <FormField
                label="Joining instructions"
                htmlFor="evt-online-inst"
                className="sm:col-span-2"
              >
                <Input
                  id="evt-online-inst"
                  placeholder="Link unlocks 15 minutes before keynote."
                  value={onlineInstructions}
                  onChange={(e) => setOnlineInstructions(e.target.value)}
                />
              </FormField>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16 pt-s8 border-t border-hairline">
            <FormField label="Organizer display name" htmlFor="evt-org-name">
              <Input
                id="evt-org-name"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
              />
            </FormField>
            <FormField label="Contact email" htmlFor="evt-contact-email">
              <Input
                id="evt-contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </FormField>
          </div>

          <Checkbox
            label="Registration is open upon publishing"
            checked={registrationOpen}
            onChange={(e) => setRegistrationOpen(e.target.checked)}
          />

          <div className="flex justify-end gap-s12 pt-s12 border-t border-hairline">
            <Link
              href="/dashboard/events"
              className={cn(buttonVariants({ variant: 'outline', size: 'md' }))}
            >
              Cancel
            </Link>
            <Button type="submit" variant="primary" size="md" isLoading={submitting}>
              Save draft
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
