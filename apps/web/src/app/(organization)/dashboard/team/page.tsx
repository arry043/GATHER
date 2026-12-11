'use client';

import * as React from 'react';
import type { OrganizationMemberItem, OrgRole } from '@gather/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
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

interface InvitationItem {
  id: string;
  email: string;
  role: 'ORGANIZATION_OWNER' | 'ORGANIZATION_MEMBER';
  status: string;
  expiresAt: string;
}

export default function DashboardTeamPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const [members, setMembers] = React.useState<OrganizationMemberItem[]>([]);
  const [invitations, setInvitations] = React.useState<InvitationItem[]>([]);
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState<OrgRole>('EVENT_MANAGER');
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);

  const activeMembership = user?.memberships.find(
    (m) => m.organizationId === user.activeOrganizationId,
  );
  const isOwner =
    activeMembership?.role === 'ORGANIZATION_OWNER' ||
    activeMembership?.role === 'ORGANIZATION_ADMIN';

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, iRes] = await Promise.all([
        apiFetch<{ members: OrganizationMemberItem[] }>('/organizations/me/members'),
        apiFetch<{ items: InvitationItem[] }>('/organizations/me/invitations'),
      ]);
      setMembers(mRes.members);
      setInvitations(iRes.items);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/organizations/me/invitations', {
        method: 'POST',
        body: JSON.stringify({ email, role }),
      });
      setEmail('');
      pushToast({ title: 'Invitation sent' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Invitation failed',
        description: err instanceof ApiError ? err.message : 'Unable to invite member.',
        tone: 'accent',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevoke(id: string) {
    await apiFetch(`/organizations/me/invitations/${id}`, { method: 'DELETE' });
    pushToast({ title: 'Invitation revoked' });
    await load();
  }

  async function handleRemoveMember(id: string) {
    try {
      await apiFetch(`/organizations/me/members/${id}`, { method: 'DELETE' });
      pushToast({ title: 'Member removed' });
      await load();
    } catch (err) {
      pushToast({
        title: 'Cannot remove member',
        description: err instanceof ApiError ? err.message : 'Unable to remove member.',
        tone: 'accent',
      });
    }
  }

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="flex flex-col gap-s24">
      <div>
        <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
          Team
        </h1>
        <p className="font-body text-body text-slate-gray">
          Invite organizers, assign workspace roles, and manage active memberships.
        </p>
      </div>

      {isOwner ? (
        <Card variant="outlined" padding="lg">
          <form
            onSubmit={handleInvite}
            className="grid grid-cols-1 sm:grid-cols-12 gap-s12 items-end"
          >
            <FormField
              label="Invite by email"
              htmlFor="inv-email"
              className="sm:col-span-6"
              required
            >
              <Input
                id="inv-email"
                type="email"
                placeholder="colleague@organization.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Role" htmlFor="inv-role" className="sm:col-span-3">
              <Select
                id="inv-role"
                value={role}
                onChange={(e) => setRole(e.target.value as OrgRole)}
              >
                <option value="ORGANIZATION_ADMIN">Admin</option>
                <option value="EVENT_MANAGER">Event Manager</option>
                <option value="VIEWER">Viewer</option>
                <option value="ORGANIZATION_MEMBER">Member</option>
                <option value="ORGANIZATION_OWNER">Owner</option>
              </Select>
            </FormField>
            <div className="sm:col-span-3">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={submitting}
                className="w-full"
              >
                Send invitation
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <section className="flex flex-col gap-s12">
        <h2 className="font-body text-body-lg font-medium text-ink-black">Members</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              {isOwner ? <TableHead>Action</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-medium">{m.fullName}</TableCell>
                <TableCell className="text-slate-gray">{m.email}</TableCell>
                <TableCell>
                  <Badge variant={m.role === 'ORGANIZATION_OWNER' ? 'accent' : 'neutral'}>
                    {m.role.replace('ORGANIZATION_', '').replace('_', ' ')}
                  </Badge>
                </TableCell>
                {isOwner ? (
                  <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => handleRemoveMember(m.id)}>
                      Remove
                    </Button>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {invitations.length > 0 ? (
        <section className="flex flex-col gap-s12">
          <h2 className="font-body text-body-lg font-medium text-ink-black">Invitations</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                {isOwner ? <TableHead>Action</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitations.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>{inv.email}</TableCell>
                  <TableCell>{inv.role === 'ORGANIZATION_OWNER' ? 'Owner' : 'Member'}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{inv.status}</Badge>
                  </TableCell>
                  {isOwner ? (
                    <TableCell>
                      {inv.status === 'PENDING' ? (
                        <Button variant="ghost" size="sm" onClick={() => handleRevoke(inv.id)}>
                          Revoke
                        </Button>
                      ) : null}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ) : null}
    </div>
  );
}
