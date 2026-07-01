'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession, signOut } from '@/lib/auth-client';

interface Project {
  id: string;
  title: string;
  practice_area: string;
  project_type: string;
  deadline: string | null;
  budget: string | null;
  budget_type: string;
  status: string;
  applicant_count: number;
  created_at: string;
  first_name?: string;
  last_name?: string;
  firm_name?: string;
}

interface Application {
  id: string;
  project_id: string;
  project_title: string;
  practice_area: string;
  deadline: string | null;
  budget: string | null;
  status: string;
  proposed_rate: string | null;
  created_at: string;
}

function statusColor(status: string) {
  const map: Record<string, string> = {
    open: 'bg-green-100 text-green-700',
    matched: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-amber-100 text-amber-700',
    completed: 'bg-slate-100 text-slate-600',
    cancelled: 'bg-red-100 text-red-500',
    pending: 'bg-yellow-100 text-yellow-700',
    accepted: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-500',
  };
  return map[status] || 'bg-slate-100 text-slate-600';
}

function DashboardContent() {
  const { data: session, isPending } = useSession();
  const searchParams = useSearchParams();
  const justPosted = searchParams.get('posted');

  const [projects, setProjects] = useState<Project[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const user = session?.user as any;
  const isHiring = user?.role === 'hiring' || !user?.role;
  const isFreelance = user?.role === 'freelance';

  useEffect(() => {
    if (!session) return;
    async function load() {
      try {
        if (isHiring) {
          const res = await fetch('/api/projects?mine=1&status=');
          if (res.ok) setProjects(await res.json());
        } else if (isFreelance) {
          const res = await fetch('/api/applications?mine=1');
          if (res.ok) setApplications(await res.json());
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session, isHiring, isFreelance]);

  if (isPending) return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-slate-400">Loading...</div>
    </div>
  );

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 mb-4">You need to sign in to view your dashboard.</p>
          <Link href="/attorneys/sign-in" className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white">Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Nav */}
      <nav className="border-b border-slate-100 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/attorneys/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <span className="text-xs font-bold text-white">LB</span>
            </div>
            <span className="font-bold text-slate-900">LexBridge</span>
          </Link>
          <div className="flex items-center gap-4">
            {isFreelance && (
              <Link href="/attorneys/projects" className="text-sm font-medium text-slate-600 hover:text-slate-900">
                Browse Projects
              </Link>
            )}
            {isHiring && (
              <Link
                href="/attorneys/post-project"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                + Post Project
              </Link>
            )}
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
                {user?.firstName?.[0] || user?.name?.[0] || '?'}
              </div>
              <button onClick={() => signOut().then(() => window.location.href = '/attorneys')}
                className="text-sm text-slate-500 hover:text-slate-700">
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* Success banner */}
        {justPosted && (
          <div className="mb-6 rounded-xl bg-green-50 border border-green-200 px-6 py-4 text-sm text-green-700 flex items-center gap-3">
            <span>🎉</span>
            <span>Your project is live! Freelance attorneys can now apply.</span>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.firstName || user?.name?.split(' ')[0] || 'Attorney'} 👋
          </h1>
          <p className="mt-1 text-slate-500">
            {isHiring ? 'Manage your projects and find the right attorney.' : 'Browse projects and manage your applications.'}
          </p>
        </div>

        {/* Hiring Dashboard */}
        {isHiring && (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Your Projects</h2>
              <Link href="/attorneys/post-project" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
                + Post a new project
              </Link>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-400">Loading...</div>
            ) : projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <div className="text-4xl mb-3">📋</div>
                <h3 className="text-lg font-semibold text-slate-700 mb-2">No projects yet</h3>
                <p className="text-slate-500 mb-6 text-sm">Post your first project and start getting applications from qualified attorneys.</p>
                <Link href="/attorneys/post-project" className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors">
                  Post Your First Project →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {projects.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-semibold text-slate-900">{p.title}</h3>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(p.status)}`}>
                            {p.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                          <span>{p.practice_area}</span>
                          <span>·</span>
                          <span>{p.project_type}</span>
                          {p.deadline && <><span>·</span><span>Due {new Date(p.deadline + 'T00:00:00').toLocaleDateString()}</span></>}
                          {p.budget && <><span>·</span><span>${p.budget} {p.budget_type}</span></>}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-indigo-600">{p.applicant_count}</div>
                          <div className="text-xs text-slate-400">applicant{p.applicant_count !== 1 ? 's' : ''}</div>
                        </div>
                        <Link href={`/attorneys/projects/${p.id}`} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors">
                          View →
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Freelance Dashboard */}
        {isFreelance && (
          <div>
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Link href="/attorneys/projects" className="rounded-2xl bg-indigo-600 p-6 text-white hover:bg-indigo-500 transition-colors">
                <div className="text-2xl mb-2">🔍</div>
                <h3 className="font-bold text-lg">Browse Projects</h3>
                <p className="text-indigo-200 text-sm mt-1">Find work that matches your expertise</p>
              </Link>
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="text-2xl mb-2">📬</div>
                <h3 className="font-bold text-lg text-slate-900">Applications</h3>
                <p className="text-3xl font-extrabold text-indigo-600 mt-2">{applications.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="text-2xl mb-2">✅</div>
                <h3 className="font-bold text-lg text-slate-900">Accepted</h3>
                <p className="text-3xl font-extrabold text-green-600 mt-2">
                  {applications.filter(a => a.status === 'accepted').length}
                </p>
              </div>
            </div>

            <h2 className="mb-4 text-lg font-semibold text-slate-900">Your Applications</h2>
            {loading ? (
              <div className="text-slate-400 text-sm">Loading...</div>
            ) : applications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <div className="text-4xl mb-3">⚖️</div>
                <h3 className="text-lg font-semibold text-slate-700 mb-2">No applications yet</h3>
                <p className="text-slate-500 mb-6 text-sm">Browse open projects and apply to ones that match your expertise.</p>
                <Link href="/attorneys/projects" className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors">
                  Browse Projects →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-900">{a.project_title}</h3>
                        <div className="flex gap-3 text-xs text-slate-500 mt-1">
                          <span>{a.practice_area}</span>
                          {a.deadline && <><span>·</span><span>Due {new Date(a.deadline + 'T00:00:00').toLocaleDateString()}</span></>}
                          {a.proposed_rate && <><span>·</span><span>Proposed: ${a.proposed_rate}</span></>}
                        </div>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor(a.status)}`}>
                        {a.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return <Suspense><DashboardContent /></Suspense>;
}
