'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ExternalLink, FileSpreadsheet, LayoutTemplate, Ticket, Trash2 } from 'lucide-react';
import {
  updateEventSchema,
  type EventDto,
  type EventType,
  type EventVisibility,
} from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function EventDetailPage() {
  const params = useParams<{ eventId: string }>();
  const router = useRouter();
  const { pushToast } = useToast();

  const [event, setEvent] = React.useState<EventDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploadingCover, setUploadingCover] = React.useState(false);
  const [uploadingMedia, setUploadingMedia] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [shortDescription, setShortDescription] = React.useState('');
  const [fullDescription, setFullDescription] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [type, setType] = React.useState<EventType>('OFFLINE');
  const [visibility, setVisibility] = React.useState<EventVisibility>('PUBLIC');
  const [startLocal, setStartLocal] = React.useState('');
  const [endLocal, setEndLocal] = React.useState('');
  const [timezone, setTimezone] = React.useState('UTC');
  const [venueName, setVenueName] = React.useState('');
  const [venueCity, setVenueCity] = React.useState('');
  const [onlinePlatform, setOnlinePlatform] = React.useState('');
  const [onlineUrl, setOnlineUrl] = React.useState('');
  const [eventLogoUrl, setEventLogoUrl] = React.useState('');
  const [promotionalVideoUrl, setPromotionalVideoUrl] = React.useState('');
  const [registrationOpen, setRegistrationOpen] = React.useState(true);

  const hydrate = React.useCallback((evt: EventDto) => {
    setEvent(evt);
    setTitle(evt.title);
    setSlug(evt.slug);
    setShortDescription(evt.shortDescription ?? '');
    setFullDescription(evt.fullDescription ?? '');
    setCategory(evt.category ?? '');
    setType(evt.type);
    setVisibility(evt.visibility);
    setStartLocal(toLocalDateTimeInput(evt.startAt));
    setEndLocal(toLocalDateTimeInput(evt.endAt));
    setTimezone(evt.timezone);
    setVenueName(evt.venueName ?? '');
    setVenueCity(evt.venueCity ?? '');
    setOnlinePlatform(evt.onlinePlatform ?? '');
    setOnlineUrl(evt.onlineUrl ?? '');
    setEventLogoUrl(evt.eventLogoUrl ?? '');
    setPromotionalVideoUrl(evt.promotionalVideoUrl ?? '');
    setRegistrationOpen(evt.registrationOpen);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await apiFetch<{ event: EventDto }>(`/events/${params.eventId}`);
        if (!cancelled) hydrate(res.event);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load event.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [params.eventId, hydrate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setError(null);

    const payload = {
      title,
      slug,
      shortDescription: shortDescription || null,
      fullDescription: fullDescription || null,
      category: category || null,
      type,
      visibility,
      venueName: venueName || null,
      venueCity: venueCity || null,
      onlinePlatform: onlinePlatform || null,
      onlineUrl: onlineUrl || null,
      eventLogoUrl: eventLogoUrl || null,
      promotionalVideoUrl: promotionalVideoUrl || null,
      startAt: new Date(startLocal).toISOString(),
      endAt: new Date(endLocal).toISOString(),
      timezone,
      registrationOpen,
    };

    const parsed = updateEventSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid event fields');
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}`, {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      hydrate(res.event);
      pushToast({ title: 'Event saved' });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update event.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !event) return;
    setUploadingCover(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/cover`, {
        method: 'POST',
        body: formData,
      });
      hydrate(res.event);
      pushToast({ title: 'Cover image updated' });
    } catch (err) {
      pushToast({
        title: 'Cover upload failed',
        description: err instanceof ApiError ? err.message : 'Invalid image file.',
        tone: 'accent',
      });
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  }

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !event) return;
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/media`, {
        method: 'POST',
        body: formData,
      });
      hydrate(res.event);
      pushToast({ title: 'Media added' });
    } catch (err) {
      pushToast({
        title: 'Media upload failed',
        description: err instanceof ApiError ? err.message : 'Invalid image file.',
        tone: 'accent',
      });
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  }

  async function handleDeleteMedia(mediaId: string) {
    if (!event) return;
    try {
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/media/${mediaId}`, {
        method: 'DELETE',
      });
      hydrate(res.event);
      pushToast({ title: 'Media removed' });
    } catch (err) {
      pushToast({
        title: 'Failed to remove media',
        description: err instanceof ApiError ? err.message : 'Please try again.',
        tone: 'accent',
      });
    }
  }

  async function handleLifecycle(
    action: 'publish' | 'unpublish' | 'cancel' | 'complete' | 'archive' | 'close-registrations',
  ) {
    if (!event) return;
    try {
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/${action}`, {
        method: 'POST',
        body: action === 'cancel' ? JSON.stringify({}) : undefined,
      });
      hydrate(res.event);
      pushToast({ title: `Event updated (${action})` });
    } catch (err) {
      pushToast({
        title: 'Action failed',
        description: err instanceof ApiError ? err.message : 'Unable to change status.',
        tone: 'accent',
      });
    }
  }

  async function handleDuplicateEvent() {
    if (!event) return;
    try {
      const res = await apiFetch<{ event: EventDto }>(`/events/${event.id}/duplicate`, {
        method: 'POST',
      });
      pushToast({ title: 'Event duplicated', description: `Created draft "${res.event.title}".` });
      router.push(`/dashboard/events/${res.event.id}`);
    } catch (err) {
      pushToast({
        title: 'Duplicate failed',
        description: err instanceof ApiError ? err.message : 'Unable to duplicate event.',
        tone: 'accent',
      });
    }
  }

  async function handleDeleteEvent() {
    if (!event) return;
    try {
      await apiFetch(`/events/${event.id}`, { method: 'DELETE' });
      pushToast({ title: 'Event deleted' });
      router.push('/dashboard/events');
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        description: err instanceof ApiError ? err.message : 'Unable to delete event.',
        tone: 'accent',
      });
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-s24">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!event) {
    return (
      <Card variant="outlined" padding="lg">
        <p className="font-body text-body-md text-sienna-brown">{error ?? 'Event not found'}</p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-s16">
        <div>
          <div className="flex items-center gap-s8 mb-s8">
            <Badge variant={event.status === 'PUBLISHED' ? 'solid' : 'neutral'}>
              {event.status}
            </Badge>
            <Badge variant="outline">{event.type}</Badge>
          </div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
            {event.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-s12">
          <Link
            href={`/dashboard/events/${event.id}/landing-page`}
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
            <span>Landing Page Builder</span>
          </Link>
          <Link
            href={`/dashboard/events/${event.id}/form`}
            className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>Registration Form</span>
          </Link>
          <Link
            href={`/dashboard/events/${event.id}/tickets`}
            className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            <span>Tickets</span>
          </Link>

          {event.status === 'PUBLISHED' ? (
            <Link
              href={`/event/${event.slug}`}
              target="_blank"
              className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}
            >
              <span>Public page</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}

          {event.status === 'DRAFT' ? (
            <Button variant="outline" size="md" onClick={() => handleLifecycle('publish')}>
              Publish event
            </Button>
          ) : null}
          {event.status === 'PUBLISHED' ? (
            <>
              <Button variant="outline" size="md" onClick={() => handleLifecycle('unpublish')}>
                Return to draft
              </Button>
              {event.registrationOpen ? (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => handleLifecycle('close-registrations')}
                >
                  Close registrations
                </Button>
              ) : null}
              <Button variant="outline" size="md" onClick={() => handleLifecycle('complete')}>
                Mark completed
              </Button>
            </>
          ) : null}
          {event.status !== 'PUBLISHED' && event.status !== 'ARCHIVED' ? (
            <Button variant="outline" size="md" onClick={() => handleLifecycle('archive')}>
              Archive
            </Button>
          ) : null}
          <Button variant="ghost" size="md" onClick={() => void handleDuplicateEvent()}>
            Duplicate
          </Button>
          {event.status !== 'CANCELLED' && event.status !== 'ARCHIVED' ? (
            <Button variant="accent" size="md" onClick={() => handleLifecycle('cancel')}>
              Cancel event
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-blush-peach px-s16 py-s12 font-label text-label-sm text-sienna-brown"
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-s24 items-start">
        <Card variant="outlined" padding="lg" className="lg:col-span-8">
          <form onSubmit={handleSave} className="flex flex-col gap-s16">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16">
              <FormField label="Title" htmlFor="edit-title" required>
                <Input
                  id="edit-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                  required
                />
              </FormField>
              <FormField label="Slug" htmlFor="edit-slug" required>
                <Input
                  id="edit-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                  required
                />
              </FormField>
            </div>

            <FormField label="Short summary" htmlFor="edit-short">
              <Input
                id="edit-short"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                disabled={event.status === 'CANCELLED'}
              />
            </FormField>

            <FormField label="Full description" htmlFor="edit-full">
              <Textarea
                id="edit-full"
                rows={4}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                disabled={event.status === 'CANCELLED'}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-s16">
              <FormField label="Category" htmlFor="edit-cat">
                <Input
                  id="edit-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="Format" htmlFor="edit-type">
                <Select
                  id="edit-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as EventType)}
                  disabled={event.status === 'CANCELLED'}
                >
                  <option value="OFFLINE">In-person</option>
                  <option value="ONLINE">Online</option>
                  <option value="HYBRID">Hybrid</option>
                </Select>
              </FormField>
              <FormField label="Visibility" htmlFor="edit-vis">
                <Select
                  id="edit-vis"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as EventVisibility)}
                  disabled={event.status === 'CANCELLED'}
                >
                  <option value="PUBLIC">Public</option>
                  <option value="UNLISTED">Unlisted</option>
                </Select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-s16">
              <FormField label="Start" htmlFor="edit-start">
                <Input
                  id="edit-start"
                  type="datetime-local"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="End" htmlFor="edit-end">
                <Input
                  id="edit-end"
                  type="datetime-local"
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="Time zone" htmlFor="edit-tz">
                <Input
                  id="edit-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16">
              <FormField label="Venue" htmlFor="edit-venue">
                <Input
                  id="edit-venue"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="City" htmlFor="edit-city">
                <Input
                  id="edit-city"
                  value={venueCity}
                  onChange={(e) => setVenueCity(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="Online platform" htmlFor="edit-platform">
                <Input
                  id="edit-platform"
                  value={onlinePlatform}
                  onChange={(e) => setOnlinePlatform(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="Online URL" htmlFor="edit-url">
                <Input
                  id="edit-url"
                  type="url"
                  value={onlineUrl}
                  onChange={(e) => setOnlineUrl(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16">
              <FormField label="Event logo URL" htmlFor="edit-logo-url">
                <Input
                  id="edit-logo-url"
                  type="url"
                  placeholder="https://..."
                  value={eventLogoUrl}
                  onChange={(e) => setEventLogoUrl(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
              <FormField label="Promotional video URL" htmlFor="edit-promo-video-url">
                <Input
                  id="edit-promo-video-url"
                  type="url"
                  placeholder="https://..."
                  value={promotionalVideoUrl}
                  onChange={(e) => setPromotionalVideoUrl(e.target.value)}
                  disabled={event.status === 'CANCELLED'}
                />
              </FormField>
            </div>

            <Checkbox
              label="Registration open"
              checked={registrationOpen}
              disabled={event.status === 'CANCELLED'}
              onChange={(e) => setRegistrationOpen(e.target.checked)}
            />

            <div className="flex items-center justify-between pt-s12 border-t border-hairline">
              {event.status !== 'PUBLISHED' ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-sienna-brown hover:bg-blush-peach"
                  onClick={handleDeleteEvent}
                >
                  Delete event
                </Button>
              ) : (
                <span />
              )}

              {event.status !== 'CANCELLED' ? (
                <Button type="submit" variant="primary" size="md" isLoading={saving}>
                  Save changes
                </Button>
              ) : null}
            </div>
          </form>
        </Card>

        <div className="lg:col-span-4 flex flex-col gap-s24">
          <Card variant="outlined" padding="lg" className="flex flex-col gap-s16">
            <h2 className="font-body text-body-lg font-medium text-ink-black">Cover image</h2>
            <div className="h-44 rounded-md bg-mist-gray border border-hairline overflow-hidden flex items-center justify-center">
              {event.coverImageUrl ? (
                <img
                  src={event.coverImageUrl}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-label text-label-sm text-ash-gray">No cover uploaded</span>
              )}
            </div>
            <label className="inline-flex w-fit cursor-pointer items-center justify-center rounded-full border border-ink-black px-s16 py-s8 font-label text-label-sm text-ink-black hover:bg-mist-gray">
              <span>{uploadingCover ? 'Uploading…' : 'Upload cover image'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploadingCover}
                onChange={handleCoverUpload}
              />
            </label>
          </Card>

          <Card variant="outlined" padding="lg" className="flex flex-col gap-s16">
            <div className="flex items-center justify-between">
              <h2 className="font-body text-body-lg font-medium text-ink-black">Event gallery</h2>
              <label className="cursor-pointer font-label text-label-sm text-ink-black hover:underline">
                <span>{uploadingMedia ? 'Uploading…' : '+ Add image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploadingMedia}
                  onChange={handleMediaUpload}
                />
              </label>
            </div>

            {event.media && event.media.length > 0 ? (
              <div className="grid grid-cols-2 gap-s12">
                {event.media.map((m) => (
                  <div
                    key={m.id}
                    className="relative rounded-md border border-hairline overflow-hidden group"
                  >
                    <img
                      src={m.url}
                      alt={m.caption ?? 'Event media'}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleDeleteMedia(m.id)}
                      aria-label="Remove image"
                      className="absolute top-s4 right-s4 w-s28 h-s28 rounded-full bg-paper-white border border-hairline flex items-center justify-center text-sienna-brown hover:bg-blush-peach"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-label text-label-sm text-slate-gray">
                No additional media uploaded yet.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
