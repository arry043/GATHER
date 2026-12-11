'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/skeleton';
import { ApiError, apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = React.useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = React.useState('Verifying your email address…');

  React.useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing from the link.');
      return;
    }

    let cancelled = false;
    async function verify() {
      try {
        await apiFetch('/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        if (!cancelled) {
          setStatus('success');
          setMessage('Your email address has been verified.');
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setMessage(
            err instanceof ApiError ? err.message : 'Verification link is invalid or has expired.',
          );
        }
      }
    }
    void verify();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <Card
      variant="outlined"
      padding="lg"
      className="text-center flex flex-col items-center gap-s16"
    >
      {status === 'loading' ? (
        <>
          <Spinner />
          <p className="font-body text-body-md text-slate-gray">{message}</p>
        </>
      ) : status === 'success' ? (
        <>
          <h2 className="font-body text-body-lg font-medium text-ink-black">Email verified</h2>
          <p className="font-label text-label-sm text-slate-gray">{message}</p>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: 'primary', size: 'md' }))}
          >
            Go to dashboard
          </Link>
        </>
      ) : (
        <>
          <h2 className="font-body text-body-lg font-medium text-sienna-brown">
            Verification failed
          </h2>
          <p className="font-label text-label-sm text-slate-gray">{message}</p>
          <Link href="/login" className={cn(buttonVariants({ variant: 'secondary', size: 'md' }))}>
            Return to sign in
          </Link>
        </>
      )}
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-fog-white flex flex-col items-center justify-center px-s16 py-s40">
      <div className="w-full max-w-md flex flex-col gap-s24">
        <div className="text-center">
          <Link href="/" className="font-body text-body-lg font-medium text-ink-black">
            GATHER
          </Link>
          <h1 className="mt-s16 font-heading text-heading-mobile sm:text-heading text-ink-black">
            Email verification
          </h1>
        </div>

        <React.Suspense
          fallback={
            <Card variant="outlined" padding="lg" className="flex justify-center">
              <Spinner />
            </Card>
          }
        >
          <VerifyEmailContent />
        </React.Suspense>
      </div>
    </div>
  );
}
