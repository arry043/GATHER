'use client';

import * as React from 'react';
import Link from 'next/link';
import { forgotPasswordSchema } from '@gather/shared';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSubmittedMessage(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to process request.');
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
            Reset password
          </h1>
          <p className="mt-s8 font-label text-label-sm text-slate-gray">
            Enter your email address and we will send a single-use reset link.
          </p>
        </div>

        <Card variant="outlined" padding="lg">
          {submittedMessage ? (
            <div className="flex flex-col gap-s16 text-center">
              <p className="font-body text-body-md text-ink-black">{submittedMessage}</p>
              <Link
                href="/login"
                className="font-label text-label-sm text-ink-black hover:underline"
              >
                Back to sign in →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-s16" noValidate>
              {error ? (
                <div
                  role="alert"
                  className="rounded-lg bg-blush-peach px-s16 py-s12 font-label text-label-sm text-sienna-brown"
                >
                  {error}
                </div>
              ) : null}

              <FormField label="Work email" htmlFor="forgot-email" required>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="elena@techinnovators.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                Send reset link
              </Button>
            </form>
          )}
        </Card>

        <p className="text-center font-label text-label-sm text-slate-gray">
          Remember your password?{' '}
          <Link href="/login" className="text-ink-black hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
