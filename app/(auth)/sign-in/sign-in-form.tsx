'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from '@/lib/auth-client';
import { btn } from '@/components/ui';
import { Alert } from '@/components/forms';
import { GoogleButton, OrDivider, safeNext } from '@/components/google-button';

export function SignInForm({ google }: { google: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'), '/dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    setError('');
    const { error } = await signIn.email({ email: String(fd.get('email')), password: String(fd.get('password')) });
    if (error) {
      setError(error.message || 'Invalid email or password.');
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Sign in to your LexBridge account.</p>

      <div className="mt-8">
        {google && (
          <>
            <GoogleButton
              disabled={loading}
              onClick={() => {
                setLoading(true);
                signIn.social({ provider: 'google', callbackURL: next });
              }}
            />
            <OrDivider label="or with email" />
          </>
        )}
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert tone="error">{error}</Alert>}
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@yourfirm.com" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
          </div>
          <button type="submit" disabled={loading} className={btn('primary', 'md', 'w-full')}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>

      <p className="mt-8 text-center text-sm text-slate-500">
        New to LexBridge?{' '}
        <Link href={`/sign-up${next !== '/dashboard' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-indigo-600 hover:text-indigo-500">
          Create an account
        </Link>
      </p>
    </>
  );
}
