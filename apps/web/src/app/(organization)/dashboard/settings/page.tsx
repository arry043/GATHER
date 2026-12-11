'use client';

import * as React from 'react';
import {
  updateOrganizationSchema,
  type OrganizationMemberItem,
  type OrganizationProfile,
  type OrganizationSubscriptionDto,
} from '@gather/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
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
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function DashboardSettingsPage() {
  const { user, refreshUser } = useAuth();
  const { pushToast } = useToast();

  const [org, setOrg] = React.useState<OrganizationProfile | null>(null);
  const [members, setMembers] = React.useState<OrganizationMemberItem[]>([]);
  const [subscription, setSubscription] = React.useState<OrganizationSubscriptionDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploadingLogo, setUploadingLogo] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [name, setName] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [contactEmail, setContactEmail] = React.useState('');
  const [contactPhone, setContactPhone] = React.useState('');
  const [websiteUrl, setWebsiteUrl] = React.useState('');
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [changingPassword, setChangingPassword] = React.useState(false);

  const activeMembership = user?.memberships.find(
    (m) => m.organizationId === user.activeOrganizationId,
  );
  const isOwner =
    activeMembership?.role === 'ORGANIZATION_OWNER' ||
    activeMembership?.role === 'ORGANIZATION_ADMIN';

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [orgRes, membersRes, subRes] = await Promise.all([
          apiFetch<{ organization: OrganizationProfile }>('/organizations/me'),
          apiFetch<{ members: OrganizationMemberItem[] }>('/organizations/me/members'),
          apiFetch<{ subscription: OrganizationSubscriptionDto }>('/subscriptions/me'),
        ]);
        if (cancelled) return;
        const o = orgRes.organization;
        setOrg(o);
        setName(o.name);
        setSlug(o.slug);
        setDescription(o.description ?? '');
        setContactEmail(o.contactEmail ?? '');
        setContactPhone(o.contactPhone ?? '');
        setWebsiteUrl(o.websiteUrl ?? '');
        setMembers(membersRes.members);
        setSubscription(subRes.subscription);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load organization settings.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [user?.activeOrganizationId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      name,
      slug,
      description: description || null,
      contactEmail: contactEmail || null,
      contactPhone: contactPhone || null,
      websiteUrl: websiteUrl || null,
    };

    const parsed = updateOrganizationSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the organization fields');
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch<{ organization: OrganizationProfile }>('/organizations/me', {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setOrg(res.organization);
      await refreshUser();
      pushToast({
        title: 'Organization updated',
        description: 'Your organization profile changes have been saved.',
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update organization.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ organization: OrganizationProfile }>('/organizations/me/logo', {
        method: 'POST',
        body: formData,
      });
      setOrg(res.organization);
      await refreshUser();
      pushToast({
        title: 'Logo updated',
        description: 'Organization logo uploaded successfully.',
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to upload organization logo.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPassword(true);
    setError(null);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      pushToast({
        title: 'Password updated',
        description: 'Your password has been changed and other sessions were signed out.',
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update password.');
    } finally {
      setChangingPassword(false);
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

  return (
    <div className="flex flex-col gap-s32">
      <div>
        <h1 className="font-heading text-heading-mobile sm:text-heading text-ink-black mb-s4">
          Organization Settings
        </h1>
        <p className="font-body text-body text-slate-gray">
          Manage your organization profile, branding, and team access.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-blush-peach px-s20 py-s12 font-label text-label-sm text-sienna-brown"
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-s24 items-start">
        <Card variant="outlined" padding="lg" className="lg:col-span-8">
          <form onSubmit={handleSave} className="flex flex-col gap-s16">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16">
              <FormField label="Organization name" htmlFor="org-name" required>
                <Input
                  id="org-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={!isOwner}
                  required
                />
              </FormField>

              <FormField label="URL slug" htmlFor="org-slug" required>
                <Input
                  id="org-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  disabled={!isOwner}
                  required
                />
              </FormField>
            </div>

            <FormField label="Description" htmlFor="org-description">
              <Textarea
                id="org-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!isOwner}
                placeholder="Describe your organization and the events you host."
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-s16">
              <FormField label="Contact email" htmlFor="org-email">
                <Input
                  id="org-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  disabled={!isOwner}
                />
              </FormField>

              <FormField label="Contact phone" htmlFor="org-phone">
                <Input
                  id="org-phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  disabled={!isOwner}
                />
              </FormField>
            </div>

            <FormField label="Website URL" htmlFor="org-website">
              <Input
                id="org-website"
                type="url"
                placeholder="https://example.org"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                disabled={!isOwner}
              />
            </FormField>

            {isOwner ? (
              <div className="pt-s8 flex justify-end">
                <Button type="submit" variant="primary" size="md" isLoading={saving}>
                  Save organization
                </Button>
              </div>
            ) : (
              <p className="font-label text-label-sm text-slate-gray">
                Only organization owners can edit profile settings.
              </p>
            )}
          </form>
        </Card>

        <Card variant="outlined" padding="lg" className="lg:col-span-4 flex flex-col gap-s16">
          <h2 className="font-body text-body-lg font-medium text-ink-black">Organization logo</h2>
          <div className="flex items-center gap-s16">
            {org?.logoUrl ? (
              <img
                src={org.logoUrl}
                alt={org.name}
                className="w-16 h-16 rounded-full object-cover border border-hairline"
              />
            ) : (
              <Avatar initials={name.slice(0, 2) || 'OR'} size="lg" tone="accent" label={name} />
            )}
            <div className="min-w-0">
              <p className="font-label text-label-sm text-ink-black font-medium truncate">{name}</p>
              <p className="font-label text-label-sm text-slate-gray">
                JPEG, PNG, or WebP (max 5 MB)
              </p>
            </div>
          </div>

          {isOwner ? (
            <label className="inline-flex w-fit cursor-pointer items-center justify-center rounded-full border border-ink-black px-s16 py-s8 font-label text-label-sm text-ink-black hover:bg-mist-gray transition-colors duration-state-change">
              <span>{uploadingLogo ? 'Uploading…' : 'Upload new logo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploadingLogo}
                onChange={handleLogoUpload}
              />
            </label>
          ) : null}
        </Card>
      </div>

      <section className="flex flex-col gap-s16">
        <h2 className="font-body text-body-lg font-medium text-ink-black">Workspace members</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.id}>
                <TableCell className="font-medium">{member.fullName}</TableCell>
                <TableCell className="text-slate-gray">{member.email}</TableCell>
                <TableCell>
                  <Badge variant={member.role === 'ORGANIZATION_OWNER' ? 'accent' : 'neutral'}>
                    {member.role.replace('ORGANIZATION_', '').replace('_', ' ')}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {subscription ? (
        <section className="flex flex-col gap-s16">
          <div className="flex items-center justify-between gap-s12">
            <h2 className="font-body text-body-lg font-medium text-ink-black">
              Plan & Usage
            </h2>
            <Badge variant="accent">
              {subscription.plan.name} · {subscription.status}
            </Badge>
          </div>
          <Card variant="outlined" padding="lg" className="grid grid-cols-1 sm:grid-cols-3 gap-s16">
            <div>
              <p className="font-label text-label-sm text-slate-gray">Active Events</p>
              <p className="font-subheading text-heading-sm text-ink-black tabular-nums mt-s4">
                {subscription.usage.eventsCount} / {subscription.plan.maxEvents}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-slate-gray">Team Members</p>
              <p className="font-subheading text-heading-sm text-ink-black tabular-nums mt-s4">
                {subscription.usage.teamMembersCount} / {subscription.plan.maxTeamMembers}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-slate-gray">Storage Used</p>
              <p className="font-subheading text-heading-sm text-ink-black tabular-nums mt-s4">
                {(subscription.usage.storageBytes / (1024 * 1024)).toFixed(2)} MB /{' '}
                {(subscription.plan.maxStorageBytes / (1024 * 1024)).toFixed(0)} MB
              </p>
            </div>
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-s16">
        <h2 className="font-body text-body-lg font-medium text-ink-black">Account Security</h2>
        <Card variant="outlined" padding="lg" className="max-w-xl">
          <form onSubmit={handleChangePassword} className="flex flex-col gap-s16">
            <FormField label="Current password" htmlFor="sec-current-password" required>
              <Input
                id="sec-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </FormField>
            <FormField
              label="New password"
              htmlFor="sec-new-password"
              hint="Minimum 8 characters."
              required
            >
              <Input
                id="sec-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </FormField>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary" size="md" isLoading={changingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </Card>
      </section>
    </div>
  );
}
