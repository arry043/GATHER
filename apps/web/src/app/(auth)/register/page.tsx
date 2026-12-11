'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { registerSchema } from '@gather/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState('');
  const [organizationName, setOrganizationName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = registerSchema.safeParse({
      fullName,
      organizationName,
      email,
      phone: phone.trim() || undefined,
      password,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the form fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to create workspace right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-fog-white flex flex-col items-center justify-center px-s16 py-s40">
      <div className="w-full max-w-md flex flex-col gap-s24">
        <div className="text-center">
          <Link href="/" className="font-body text-body-lg font-medium text-ink-black">
            GATHER
          </Link>
          <h1 className="mt-s16 font-heading text-heading-mobile sm:text-heading text-ink-black">
            Create workspace
          </h1>
          <p className="mt-s8 font-label text-label-sm text-slate-gray">
            Register your organization to start publishing events.
          </p>
        </div>

        <Card variant="outlined" padding="lg">
          <form onSubmit={handleSubmit} className="flex flex-col gap-s16" noValidate>
            {error ? (
              <div
                role="alert"
                className="rounded-lg bg-blush-peach px-s16 py-s12 font-label text-label-sm text-sienna-brown"
              >
                {error}
              </div>
            ) : null}

            <FormField label="Full name" htmlFor="register-name" required>
              <Input
                id="register-name"
                autoComplete="name"
                placeholder="Elena Vance"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Organization name" htmlFor="register-org" required>
              <Input
                id="register-org"
                placeholder="Tech Innovators Society"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Work email" htmlFor="register-email" required>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="elena@techinnovators.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Phone number (optional)" htmlFor="register-phone">
              <Input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+1 (555) 234-5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="register-password"
              hint="Minimum 8 characters."
              required
            >
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="w-full"
            >
              Create organization
            </Button>
          </form>
        </Card>

        <p className="text-center font-label text-label-sm text-slate-gray">
          Already have an account?{' '}
          <Link href="/login" className="text-ink-black hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
