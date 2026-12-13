import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Gavel, Repeat, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/ui';
import { getSession } from '@/lib/session';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSession()) redirect('/dashboard');
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-40 top-1/3 h-[480px] w-[480px] rounded-full bg-indigo-600/30 blur-3xl" />
        <Link href="/" className="relative">
          <Logo dark />
        </Link>
        <div className="relative mt-auto max-w-md">
          <p className="font-display text-4xl leading-tight">
            Coverage for tomorrow&rsquo;s hearing. Help with next month&rsquo;s caseload.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-slate-300">
            <li className="flex gap-3">
              <Gavel className="h-5 w-5 shrink-0 text-amber-400" aria-hidden />
              Post an appearance with a set fee. With instant booking, the first qualified attorney who claims it is hired.
            </li>
            <li className="flex gap-3">
              <Repeat className="h-5 w-5 shrink-0 text-violet-400" aria-hidden />
              Projects, hourly work and monthly subscriptions, with time tracking built in.
            </li>
            <li className="flex gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden />
              Client details stay sealed until you hire someone.
            </li>
          </ul>
        </div>
      </aside>
      <main className="flex flex-col px-6 py-10 sm:px-12">
        <Link href="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto my-auto w-full max-w-sm py-10">{children}</div>
      </main>
    </div>
  );
}
