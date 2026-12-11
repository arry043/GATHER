'use client';

import * as React from 'react';
import type { AdminDashboardDto } from '@gather/shared';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiFetch } from '@/lib/api-client';

export function AdminOverview() {
  const [data, setData] = React.useState<AdminDashboardDto | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void apiFetch<{ dashboard: AdminDashboardDto }>('/admin/dashboard')
      .then((res) => setData(res.dashboard))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <>
      <section>
        <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
          Platform Administration
        </h1>
        <p className="font-body text-body text-slate-gray">
          Platform-wide aggregates, tenant governance, and moderation activity.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-s20 items-stretch">
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Organizations</span>
          <p className="mt-s8 font-subheading text-heading-sm tabular-nums">
            {data.totalOrganizations}
          </p>
          <span className="font-label text-label-sm text-ash-gray tabular-nums">
            {data.activeOrganizations} active · {data.inactiveOrganizations} inactive
          </span>
        </Card>
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Events</span>
          <p className="mt-s8 font-subheading text-heading-sm tabular-nums">{data.totalEvents}</p>
          <span className="font-label text-label-sm text-ash-gray tabular-nums">
            {data.publishedEvents} published · {data.draftEvents} draft
          </span>
        </Card>
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Total Registrations</span>
          <p className="mt-s8 font-subheading text-heading-sm tabular-nums">
            {data.totalRegistrations}
          </p>
        </Card>
        <Card variant="outlined" padding="lg">
          <span className="font-label text-label-sm text-slate-gray">Open Reports</span>
          <p className="mt-s8 font-subheading text-heading-sm text-sienna-brown tabular-nums">
            {data.openReports}
          </p>
        </Card>
      </section>

      <section className="flex flex-col gap-s16">
        <h2 className="font-body text-body-lg font-medium text-ink-black">
          Recent administrative activity
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.recentActivity.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.actorEmail}</TableCell>
                <TableCell>
                  <Badge variant="neutral">{item.action}</Badge>
                </TableCell>
                <TableCell className="font-mono text-mono-sm text-slate-gray">
                  {item.targetType} · {item.targetId.slice(0, 8)}
                </TableCell>
                <TableCell className="font-label text-label-sm text-slate-gray">
                  {new Date(item.createdAt).toLocaleString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </>
  );
}
