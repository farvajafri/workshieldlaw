import Link from 'next/link';
import { Logo, btn } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <Logo />
      <h1 className="mt-10 text-2xl font-semibold text-slate-900">We couldn&rsquo;t find that page</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        It may have been removed, or it&rsquo;s an opportunity you don&rsquo;t have access to.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/dashboard" className={btn('primary')}>Go to dashboard</Link>
        <Link href="/" className={btn('secondary')}>Home</Link>
      </div>
    </div>
  );
}
