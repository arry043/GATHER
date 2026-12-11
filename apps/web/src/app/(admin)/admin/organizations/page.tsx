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

interface AdminOrgItem {
  id: string;
  name: string;
  slug: string;
  contactEmail: string | null;
  isActive: boolean;
  eventCount: number;
  memberCount: number;
  createdAt: string;
}

export default function AdminOrganizationsPage() {
  const { pushToast } = useToast();
  const [items, setItems] = React.useState<AdminOrgItem[]>([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ items: AdminOrgItem[] }>(`/admin/organizations${q}`);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [search]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function toggleStatus(org: AdminOrgItem) {
    await apiFetch(`/admin/organizations/${org.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !org.isActive }),
    });
    pushToast({
      title: org.isActive ? 'Organization deactivated' : 'Organization activated',
    });
    await load();
  }

  return (
    <div className="flex flex-col gap-s24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-s16">
        <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black">
          Organizations
        </h1>
        <div className="w-64">
          <Input
            type="search"
            placeholder="Search organizations…"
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
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Events</TableHead>
              <TableHead>Members</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((org) => (
              <TableRow key={org.id}>
                <TableCell className="font-medium">{org.name}</TableCell>
                <TableCell className="font-mono text-mono-sm text-slate-gray">{org.slug}</TableCell>
                <TableCell className="tabular-nums">{org.eventCount}</TableCell>
                <TableCell className="tabular-nums">{org.memberCount}</TableCell>
                <TableCell>
                  <Badge variant={org.isActive ? 'solid' : 'accent'}>
                    {org.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" onClick={() => toggleStatus(org)}>
                    {org.isActive ? 'Deactivate' : 'Activate'}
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
