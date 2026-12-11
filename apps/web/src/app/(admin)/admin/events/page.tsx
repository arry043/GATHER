'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { apiFetch } from '@/lib/api-client';

interface AdminEventItem {
  id: string;
  title: string;
  slug: string;
  status: string;
  organizationName: string;
  registeredCount: number;
  reportCount: number;
}

export default function AdminEventsPage() {
  const { pushToast } = useToast();
  const [items, setItems] = React.useState<AdminEventItem[]>([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ items: AdminEventItem[] }>(`/admin/events${q}`);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [search]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function moderate(eventId: string, action: 'TAKE_DOWN' | 'RESTORE') {
    await apiFetch(`/admin/events/${eventId}/moderate`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        reason: action === 'TAKE_DOWN' ? 'Policy review takedown' : 'Restored by administrator',
      }),
    });
    pushToast({ title: action === 'TAKE_DOWN' ? 'Event taken down' : 'Event restored to draft' });
    await load();
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
          Platform Events
        </h1>
        <div className="w-64">
          <Input
            type="search"
            placeholder="Search events…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event</TableHead>
              <TableHead>Organization</TableHead>
              <TableHead>Registrations</TableHead>
              <TableHead>Reports</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Moderation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((ev) => (
              <TableRow key={ev.id}>
                <TableCell className="font-medium">{ev.title}</TableCell>
                <TableCell className="text-slate-gray">{ev.organizationName}</TableCell>
                <TableCell className="tabular-nums">{ev.registeredCount}</TableCell>
                <TableCell className="tabular-nums">{ev.reportCount}</TableCell>
                <TableCell>
                  <Badge variant={ev.status === 'PUBLISHED' ? 'solid' : 'neutral'}>
                    {ev.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {ev.status !== 'CANCELLED' ? (
                    <Button variant="accent" size="sm" onClick={() => moderate(ev.id, 'TAKE_DOWN')}>
                      Take down
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => moderate(ev.id, 'RESTORE')}>
                      Restore
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
