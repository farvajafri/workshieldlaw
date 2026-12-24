'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Briefcase,
  CreditCard,
  ShieldCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { signOut } from '@/lib/auth-client';
import { Avatar, Logo, btn, cn } from './ui';

type ShellUser = { id: string; name: string; firstName: string | null; lastName: string | null; firmName: string | null; headline: string | null };

// Detail pages like /opportunities/[id] belong to different sections depending on who is
// looking (the poster, the hired attorney, or someone browsing). Those pages render
// <ActiveNav href=…/> to say which sidebar item to highlight.
const ActiveNavContext = createContext<{ override: string | null; set: (href: string | null) => void }>({
  override: null,
  set: () => {},
});

export function ActiveNav({ href }: { href: string }) {
  const { set } = useContext(ActiveNavContext);
  useEffect(() => {
    set(href);
    return () => set(null);
  }, [href, set]);
  return null;
}

const NAV = [
  { section: null, items: [{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    section: 'Hire',
    items: [
      { href: '/postings', label: 'My postings', icon: ClipboardList },
      { href: '/lawyers', label: 'Find attorneys', icon: Users },
    ],
  },
  {
    section: 'Work',
    items: [
      { href: '/opportunities', label: 'Find work', icon: Search },
      { href: '/work', label: 'My work', icon: Briefcase },
    ],
  },
  {
    section: null,
    items: [
      { href: '/messages', label: 'Messages', icon: MessageSquare, badge: 'messages' as const },
      { href: '/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' as const },
      { href: '/payments', label: 'Payments', icon: CreditCard, only: 'payments' as const },
      { href: '/profile', label: 'Profile', icon: UserRound },
      { href: '/admin', label: 'Admin', icon: ShieldCheck, only: 'admin' as const },
    ],
  },
];

export type ShellCounts = { messages: number; notifications: number };
export type ShellFlags = { admin: boolean; payments: boolean };

function NavLinks({ counts, flags, onNavigate }: { counts: ShellCounts; flags: ShellFlags; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { override } = useContext(ActiveNavContext);
  const isActive = (href: string) => {
    if (override) return href === override;
    // Don't guess for opportunity detail pages; the page sets the override itself.
    if (/^\/opportunities\/[^/]+/.test(pathname)) return false;
    return pathname === href || pathname.startsWith(href + '/');
  };
  return (
    <nav className="flex flex-1 flex-col gap-5">
      {NAV.map((group, i) => (
        <div key={i}>
          {group.section && (
            <div className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{group.section}</div>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              if ('only' in item && item.only && !flags[item.only]) return null;
              const active = isActive(item.href);
              const badge = 'badge' in item && item.badge ? counts[item.badge] : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                      active ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200' : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900',
                    )}
                  >
                    <item.icon className={cn('h-4 w-4', active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600')} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {badge > 0 && (
                      <span className="rounded-full bg-indigo-600 px-1.5 py-px text-[11px] font-semibold text-white tabular-nums">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserBlock({ user }: { user: ShellUser }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-3 rounded-lg px-2 py-2">
      <Avatar person={user} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-900">{user.name}</div>
        <div className="truncate text-xs text-slate-500">{user.firmName || user.headline || 'LexBridge member'}</div>
      </div>
      <button
        type="button"
        title="Sign out"
        aria-label="Sign out"
        onClick={async () => {
          await signOut();
          router.push('/');
          router.refresh();
        }}
        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
      >
        <LogOut className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

// The layout renders once and is kept across navigations, so badge counts are
// refreshed from the server after each navigation, on focus, and every minute.
function useLiveCounts(initial: ShellCounts) {
  const pathname = usePathname();
  const [counts, setCounts] = useState(initial);
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial.messages !== prevInitial.messages || initial.notifications !== prevInitial.notifications) {
    setPrevInitial(initial);
    setCounts(initial);
  }
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch('/api/me/counts', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((c: ShellCounts | null) => {
          if (alive && c) setCounts({ messages: c.messages, notifications: c.notifications });
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    window.addEventListener('focus', load);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [pathname]);
  return counts;
}

export function AppShell({
  user,
  counts: initialCounts,
  flags,
  children,
}: {
  user: ShellUser;
  counts: ShellCounts;
  flags: ShellFlags;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [override, setOverride] = useState<string | null>(null);
  const counts = useLiveCounts(initialCounts);
  const nav = useMemo(() => ({ override, set: setOverride }), [override]);
  const sidebar = (close?: () => void) => (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <Link href="/dashboard" className="px-2" onClick={close}>
        <Logo />
      </Link>
      <Link href="/post" onClick={close} className={btn('primary', 'md', 'w-full')}>
        <Plus className="h-4 w-4" aria-hidden /> Post work
      </Link>
      <NavLinks counts={counts} flags={flags} onNavigate={close} />
      <UserBlock user={user} />
    </div>
  );

  return (
    <ActiveNavContext.Provider value={nav}>
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-slate-100/70 lg:block">{sidebar()}</aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/dashboard">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            aria-label={counts.notifications ? `Notifications (${counts.notifications} unread)` : 'Notifications'}
            className="relative rounded-md p-2 text-slate-600 hover:bg-slate-100"
          >
            <Bell className="h-5 w-5" aria-hidden />
            {counts.notifications > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-600" />}
          </Link>
          <Link href="/post" className={btn('primary', 'sm')}>
            <Plus className="h-3.5 w-3.5" aria-hidden /> Post
          </Link>
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-md p-2 text-slate-600 hover:bg-slate-100">
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-slate-50 shadow-xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 rounded-md p-1.5 text-slate-500 hover:bg-slate-200">
              <X className="h-5 w-5" aria-hidden />
            </button>
            {sidebar(() => setOpen(false))}
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10">{children}</div>
      </main>
    </div>
    </ActiveNavContext.Provider>
  );
}
