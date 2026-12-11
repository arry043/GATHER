'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { resetPasswordSchema } from '@gather/shared';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/skeleton';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const parsed = resetPasswordSchema.safeParse({ token, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid reset request');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (done) {
    return (
      <Card
        variant="outlined"
        padding="lg"
        className="text-center flex flex-col items-center gap-s16"
      >
        <h2 className="font-body text-body-lg font-medium text-ink-black">Password updated</h2>
        <p className="font-label text-label-sm text-slate-gray">
          Your password has been reset and previous sessions were signed out.
        </p>
        <Link href="/login" className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}>
          Sign in with new password
        </Link>
      </Card>
    );
  }

  return (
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

        <FormField
          label="New password"
          htmlFor="reset-password"
          hint="Minimum 8 characters."
          required
        >
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </FormField>

        <FormField label="Confirm password" htmlFor="reset-password-confirm" required>
          <Input
            id="reset-password-confirm"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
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
          Reset password
        </Button>
      </form>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-fog-white flex flex-col items-center justify-center px-s16 py-s40">
      <div className="w-full max-w-md flex flex-col gap-s24">
        <div className="text-center">
          <Link href="/" className="font-body text-body-lg font-medium text-ink-black">
            GATHER
          </Link>
          <h1 className="mt-s16 font-heading text-heading-mobile sm:text-heading text-ink-black">
            Choose a new password
          </h1>
        </div>

        <React.Suspense
          fallback={
            <Card variant="outlined" padding="lg" className="flex justify-center">
              <Spinner />
            </Card>
          }
        >
          <ResetPasswordForm />
        </React.Suspense>
      </div>
    </div>
  );
}
