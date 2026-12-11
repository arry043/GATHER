'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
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

interface AdminLogItem {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
}

export default function AdminSettingsPage() {
  const [items, setItems] = React.useState<AdminLogItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    void apiFetch<{ items: AdminLogItem[] }>('/admin/activity')
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col gap-s24">
      <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
        Administrative Activity Logs
      </h1>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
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
            {items.map((log) => (
              <TableRow key={log.id}>
                <TableCell>{log.actorEmail}</TableCell>
                <TableCell>
                  <Badge variant="neutral">{log.action}</Badge>
                </TableCell>
                <TableCell className="font-mono text-mono-sm text-slate-gray">
                  {log.targetType} · {log.targetId}
                </TableCell>
                <TableCell className="font-label text-label-sm text-slate-gray">
                  {new Date(log.createdAt).toLocaleString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
