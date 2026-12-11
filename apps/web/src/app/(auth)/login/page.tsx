'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { loginSchema } from '@gather/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please enter valid credentials');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in right now. Please try again.');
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
            Sign in
          </h1>
          <p className="mt-s8 font-label text-label-sm text-slate-gray">
            Access your organization workspace and events.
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

            <FormField label="Work email" htmlFor="login-email" required>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="elena@techinnovators.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </FormField>

            <FormField label="Password" htmlFor="login-password" required>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>

            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="font-label text-label-sm text-slate-gray hover:text-ink-black hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="w-full"
            >
              Sign in
            </Button>
          </form>
        </Card>

        <p className="text-center font-label text-label-sm text-slate-gray">
          New organization?{' '}
          <Link href="/register" className="text-ink-black hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
