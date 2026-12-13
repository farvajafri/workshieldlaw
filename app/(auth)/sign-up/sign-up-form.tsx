'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Briefcase, Scale } from 'lucide-react';
import { signIn, signUp } from '@/lib/auth-client';
import { US_STATES } from '@/lib/constants';
import { btn, cn } from '@/components/ui';
import { Alert } from '@/components/forms';
import { GoogleButton, OrDivider, safeNext } from '@/components/google-button';

type Role = 'hiring' | 'freelance';

export function SignUpForm({ google }: { google: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<Role>(params.get('role') === 'freelance' ? 'freelance' : 'hiring');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const next = safeNext(params.get('next'), role === 'freelance' ? '/profile?welcome=1' : '/dashboard?welcome=1');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const firstName = String(fd.get('firstName')).trim();
    const lastName = String(fd.get('lastName')).trim();
    setLoading(true);
    setError('');
    const { error } = await signUp.email({
      email: String(fd.get('email')).trim(),
      password: String(fd.get('password')),
      name: `${firstName} ${lastName}`.trim(),
      role,
      firstName,
      lastName,
      firmName: String(fd.get('firmName') ?? '').trim() || undefined,
      barState: String(fd.get('barState') ?? '') || undefined,
    });
    if (error) {
      setError(error.message || 'Could not create your account.');
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  const roles: { key: Role; title: string; sub: string; icon: typeof Scale }[] = [
    { key: 'hiring', title: 'I need help', sub: 'Hire attorneys', icon: Briefcase },
    { key: 'freelance', title: 'I want work', sub: 'Cover hearings & projects', icon: Scale },
  ];

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Create your account</h1>
      <p className="mt-1 text-sm text-slate-500">
        One account does both. You can hire and take work, and switch any time.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-2" role="radiogroup" aria-label="What brings you here">
        {roles.map((r) => (
          <button
            key={r.key}
            type="button"
            role="radio"
            aria-checked={role === r.key}
            onClick={() => setRole(r.key)}
            className={cn(
              'flex flex-col items-start rounded-lg border p-3 text-left transition',
              role === r.key ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-slate-300',
            )}
          >
            <r.icon className={cn('mb-2 h-5 w-5', role === r.key ? 'text-indigo-600' : 'text-slate-400')} aria-hidden />
            <span className="text-sm font-semibold text-slate-900">{r.title}</span>
            <span className="text-xs text-slate-500">{r.sub}</span>
          </button>
        ))}
      </div>

      <div className="mt-6">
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="firstName" className="label">First name</label>
              <input id="firstName" name="firstName" required autoComplete="given-name" className="input" />
            </div>
            <div>
              <label htmlFor="lastName" className="label">Last name</label>
              <input id="lastName" name="lastName" required autoComplete="family-name" className="input" />
            </div>
          </div>
          {role === 'hiring' ? (
            <div>
              <label htmlFor="firmName" className="label">Firm name <span className="font-normal text-slate-400">(optional)</span></label>
              <input id="firmName" name="firmName" autoComplete="organization" className="input" placeholder="Smith & Associates" />
            </div>
          ) : (
            <div>
              <label htmlFor="barState" className="label">Primary bar admission</label>
              <select id="barState" name="barState" required className="input" defaultValue="">
                <option value="" disabled>Choose a state</option>
                {US_STATES.map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="email" className="label">Work email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="you@yourfirm.com" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
            <p className="hint">At least 8 characters.</p>
          </div>
          <button type="submit" disabled={loading} className={btn('primary', 'md', 'w-full')}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </div>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link href="/sign-in" className="font-semibold text-indigo-600 hover:text-indigo-500">
          Sign in
        </Link>
      </p>
    </>
  );
}
