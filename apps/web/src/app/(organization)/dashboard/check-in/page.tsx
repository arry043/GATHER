'use client';

import * as React from 'react';
import { Camera, QrCode, Search } from 'lucide-react';
import type {
  AttendanceStatsDto,
  CheckInVerificationResultDto,
  EventDto,
  ParticipantListItemDto,
} from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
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

interface BarcodeDetectorInstance {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
}

export default function DashboardCheckInPage() {
  const { pushToast } = useToast();
  const [events, setEvents] = React.useState<EventDto[]>([]);
  const [eventId, setEventId] = React.useState('');
  const [stats, setStats] = React.useState<AttendanceStatsDto | null>(null);
  const [codeInput, setCodeInput] = React.useState('');
  const [result, setResult] = React.useState<CheckInVerificationResultDto | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchResults, setSearchResults] = React.useState<ParticipantListItemDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [processing, setProcessing] = React.useState(false);

  const [cameraActive, setCameraActive] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  React.useEffect(() => {
    async function loadEvents() {
      try {
        const res = await apiFetch<{ items: EventDto[] }>('/events?limit=50');
        setEvents(res.items);
        if (res.items[0]) setEventId(res.items[0].id);
      } finally {
        setLoading(false);
      }
    }
    void loadEvents();
  }, []);

  const loadStats = React.useCallback(async () => {
    if (!eventId) return;
    try {
      const res = await apiFetch<{ stats: AttendanceStatsDto }>(
        `/events/${eventId}/check-in/stats`,
      );
      setStats(res.stats);
    } catch {
      setStats(null);
    }
  }, [eventId]);

  React.useEffect(() => {
    void loadStats();
  }, [loadStats]);

  React.useEffect(() => {
    if (!eventId || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      void apiFetch<{ items: ParticipantListItemDto[] }>(
        `/participants?eventId=${eventId}&search=${encodeURIComponent(searchQuery.trim())}&limit=10`,
      )
        .then((res) => setSearchResults(res.items))
        .catch(() => setSearchResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [eventId, searchQuery]);

  const performCheckIn = React.useCallback(
    async (code: string, method: 'QR_SCAN' | 'MANUAL_REF' | 'MANUAL_LIST') => {
      if (!eventId || !code.trim()) return;
      setProcessing(true);
      try {
        const res = await apiFetch<CheckInVerificationResultDto>(`/events/${eventId}/check-in`, {
          method: 'POST',
          body: JSON.stringify({ code: code.trim(), method }),
        });
        setResult(res);
        if (res.outcome === 'CHECKED_IN') {
          pushToast({ title: 'Checked in', description: res.ticket?.participantName ?? code });
          await loadStats();
        } else {
          pushToast({
            title: res.outcome.replace(/_/g, ' '),
            description: res.message,
            tone: 'accent',
          });
        }
      } catch (err) {
        pushToast({
          title: 'Check-in error',
          description: err instanceof ApiError ? err.message : 'Unable to check in.',
          tone: 'accent',
        });
      } finally {
        setProcessing(false);
      }
    },
    [eventId, loadStats, pushToast],
  );

  React.useEffect(() => {
    if (!cameraActive) return;
    let stream: MediaStream | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const BarcodeDetectorCtor = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorInstance;
          }
        ).BarcodeDetector;

        if (!BarcodeDetectorCtor) {
          pushToast({
            title: 'Camera QR detection unavailable',
            description: 'Use manual ticket reference entry or participant search below.',
            tone: 'accent',
          });
          setCameraActive(false);
          return;
        }

        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        intervalId = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              setCameraActive(false);
              setCodeInput(codes[0].rawValue);
              await performCheckIn(codes[0].rawValue, 'QR_SCAN');
            }
          } catch {
            // Ignore single-frame detection errors
          }
        }, 500);
      } catch {
        pushToast({
          title: 'Camera permission denied',
          description: 'Use manual ticket reference entry below.',
          tone: 'accent',
        });
        setCameraActive(false);
      }
    }

    void startCamera();
    return () => {
      if (intervalId) clearInterval(intervalId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraActive, performCheckIn, pushToast]);

  if (loading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (events.length === 0) {
    return (
      <EmptyState
        icon={<QrCode className="h-5 w-5" />}
        title="No events available for check-in"
        description="Create and publish an event first to manage attendee check-in."
      />
    );
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <div>
          <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
            QR Check-in
          </h1>
          <p className="font-body text-body text-slate-gray">
            Verify digital passes, scan QR codes, and track live venue attendance.
          </p>
        </div>

        <div className="w-64">
          <Select
            aria-label="Select event for check-in"
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setResult(null);
            }}
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-s20">
          <Card variant="outlined" padding="lg">
            <span className="font-label text-label-sm text-slate-gray">Eligible</span>
            <p className="mt-s8 font-subheading text-heading-sm tabular-nums">
              {stats.totalEligible}
            </p>
          </Card>
          <Card variant="outlined" padding="lg">
            <span className="font-label text-label-sm text-slate-gray">Checked In</span>
            <p className="mt-s8 font-subheading text-heading-sm tabular-nums">
              {stats.checkedInCount}
            </p>
          </Card>
          <Card variant="outlined" padding="lg">
            <span className="font-label text-label-sm text-slate-gray">Pending</span>
            <p className="mt-s8 font-subheading text-heading-sm tabular-nums">
              {stats.pendingCount}
            </p>
          </Card>
          <Card variant="outlined" padding="lg">
            <span className="font-label text-label-sm text-slate-gray">Attendance Rate</span>
            <p className="mt-s8 font-subheading text-heading-sm text-sienna-brown tabular-nums">
              {stats.attendanceRatePercent}%
            </p>
          </Card>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-s24 items-start">
        <Card variant="outlined" padding="lg" className="lg:col-span-6 flex flex-col gap-s16">
          <div className="flex items-center justify-between">
            <h2 className="font-body text-body-lg font-medium text-ink-black">
              Scan or enter ticket code
            </h2>
            <Button
              variant={cameraActive ? 'accent' : 'outline'}
              size="sm"
              onClick={() => setCameraActive((prev) => !prev)}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{cameraActive ? 'Stop camera' : 'Scan QR'}</span>
            </Button>
          </div>

          {cameraActive ? (
            <div className="rounded-xl overflow-hidden border border-hairline bg-ink-black">
              <video ref={videoRef} className="w-full h-56 object-cover" muted playsInline />
            </div>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void performCheckIn(codeInput, 'MANUAL_REF');
            }}
            className="flex gap-s12"
          >
            <Input
              placeholder="Paste QR token or TKT-2026-... / GTH-..."
              aria-label="Ticket reference or QR token"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
            />
            <Button type="submit" variant="primary" size="md" isLoading={processing}>
              Check in
            </Button>
          </form>

          {result ? (
            <div
              role="status"
              className={
                result.outcome === 'CHECKED_IN' || result.outcome === 'VALID'
                  ? 'rounded-xl bg-mist-gray p-s16'
                  : 'rounded-xl bg-blush-peach p-s16 text-sienna-brown'
              }
            >
              <div className="flex items-center justify-between gap-s8 mb-s4">
                <span className="font-label text-label-sm font-medium">
                  {result.outcome.replace(/_/g, ' ')}
                </span>
                {result.ticket ? (
                  <span className="font-mono text-mono-sm">{result.ticket.ticketReference}</span>
                ) : null}
              </div>
              <p className="font-label text-label-sm">{result.message}</p>
              {result.ticket?.participantName ? (
                <p className="mt-s4 font-body text-body-md font-medium">
                  {result.ticket.participantName} · {result.ticket.ticketName}
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>

        <Card variant="outlined" padding="lg" className="lg:col-span-6 flex flex-col gap-s16">
          <h2 className="font-body text-body-lg font-medium text-ink-black">
            Manual participant search
          </h2>
          <Input
            type="search"
            placeholder="Search attendee by name, email, or registration ID…"
            aria-label="Search attendee for check-in"
            leadingIcon={<Search className="h-4 w-4" />}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {searchResults.length > 0 ? (
            <div className="divide-y divide-hairline rounded-xl border border-hairline">
              {searchResults.map((p) => (
                <div key={p.id} className="px-s16 py-s12 flex items-center justify-between gap-s12">
                  <div className="min-w-0">
                    <p className="font-label text-label-sm font-medium text-ink-black truncate">
                      {p.participantName ?? 'Attendee'}
                    </p>
                    <p className="font-mono text-mono-sm text-slate-gray truncate">
                      {p.referenceCode} · {p.ticketName}
                    </p>
                  </div>
                  {p.checkedIn ? (
                    <Badge variant="solid">Checked in</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={processing || p.status === 'CANCELLED'}
                      onClick={() => performCheckIn(p.referenceCode, 'MANUAL_LIST')}
                    >
                      Check in
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      {stats && stats.recentCheckIns.length > 0 ? (
        <section className="flex flex-col gap-s12">
          <h2 className="font-body text-body-lg font-medium text-ink-black">Recent check-ins</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Attendee</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Staff</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.recentCheckIns.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-mono-sm text-slate-gray">
                    {row.ticketReference}
                  </TableCell>
                  <TableCell className="font-medium">{row.participantName ?? 'Attendee'}</TableCell>
                  <TableCell>{row.ticketName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{row.method}</Badge>
                  </TableCell>
                  <TableCell className="text-slate-gray">{row.staffName ?? '—'}</TableCell>
                  <TableCell className="font-label text-label-sm text-slate-gray tabular-nums">
                    {new Date(row.checkedInAt).toLocaleTimeString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ) : null}
    </div>
  );
}
