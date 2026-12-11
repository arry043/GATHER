'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

interface AdminReportItem {
  id: string;
  eventTitle: string;
  organizationName: string;
  reporterEmail: string;
  reason: string;
  details: string;
  status: string;
}

export default function AdminReportsPage() {
  const { pushToast } = useToast();
  const [items, setItems] = React.useState<AdminReportItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ items: AdminReportItem[] }>('/admin/reports');
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function updateReport(id: string, status: 'RESOLVED' | 'DISMISSED') {
    await apiFetch(`/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes: `Marked ${status.toLowerCase()} by admin` }),
    });
    pushToast({ title: `Report ${status.toLowerCase()}` });
    await load();
  }

  return (
    <div className="flex flex-col gap-s24">
      <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
        Moderation Reports
      </h1>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((rep) => (
              <TableRow key={rep.id}>
                <TableCell>
                  <p className="font-medium">{rep.eventTitle}</p>
                  <p className="font-label text-label-sm text-slate-gray">{rep.details}</p>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{rep.reason}</Badge>
                </TableCell>
                <TableCell className="text-slate-gray">{rep.reporterEmail}</TableCell>
                <TableCell>
                  <Badge variant={rep.status === 'OPEN' ? 'accent' : 'neutral'}>{rep.status}</Badge>
                </TableCell>
                <TableCell className="flex gap-s8">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => updateReport(rep.id, 'RESOLVED')}
                  >
                    Resolve
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => updateReport(rep.id, 'DISMISSED')}
                  >
                    Dismiss
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
