'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const PRACTICE_AREAS = [
  'All Areas', 'Tax Law', 'Criminal Defense', 'Estate Planning', 'Corporate',
  'Real Estate', 'Family Law', 'Employment', 'IP & Patents',
  'Civil Litigation', 'Bankruptcy', 'Immigration', 'Other',
];

const PROJECT_TYPE_LABELS: Record<string, string> = {
  brief: 'Brief / Motion', memo: 'Legal Memo', contract: 'Contract',
  research: 'Research', discovery: 'Discovery', appeal: 'Appellate', other: 'Other',
};

interface Project {
  id: string;
  title: string;
  description: string;
  practice_area: string;
  project_type: string;
  deadline: string | null;
  budget: string | null;
  budget_type: string;
  status: string;
  applicant_count: number;
  created_at: string;
  first_name: string;
  last_name: string;
  firm_name: string | null;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [practiceArea, setPracticeArea] = useState('All Areas');

  useEffect(() => {
    const params = new URLSearchParams({ status: 'open' });
    if (search) params.set('search', search);
    if (practiceArea !== 'All Areas') params.set('practice_area', practiceArea);

    setLoading(true);
    fetch(`/api/projects?${params}`)
      .then(r => r.json())
      .then(d => setProjects(Array.isArray(d) ? d : []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [search, practiceArea]);

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-100 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/attorneys/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <span className="text-xs font-bold text-white">LB</span>
            </div>
            <span className="font-bold text-slate-900">LexBridge</span>
          </Link>
          <Link href="/attorneys/dashboard" className="text-sm text-slate-500 hover:text-slate-700">← Dashboard</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Open Projects</h1>
          <p className="mt-1 text-slate-500">Browse projects posted by law firms. Apply to work on ones that match your expertise.</p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <select
            value={practiceArea}
            onChange={(e) => setPracticeArea(e.target.value)}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {PRACTICE_AREAS.map(pa => <option key={pa}>{pa}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-400">Loading projects...</div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
            <div className="text-4xl mb-3">🔍</div>
            <p className="text-slate-600 font-semibold">No projects found</p>
            <p className="text-slate-400 text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="space-y-4">
            {projects.map((p) => (
              <Link key={p.id} href={`/attorneys/projects/${p.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-md hover:border-indigo-200 transition-all">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="font-semibold text-slate-900 text-lg">{p.title}</h2>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {p.practice_area}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {PROJECT_TYPE_LABELS[p.project_type] || p.project_type}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 leading-relaxed line-clamp-2">{p.description}</p>
                    <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                      <span>{p.firm_name || `${p.first_name} ${p.last_name}`}</span>
                      {p.deadline && <><span>·</span><span>Due {new Date(p.deadline + 'T00:00:00').toLocaleDateString()}</span></>}
                      <span>·</span>
                      <span>Posted {new Date(p.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {p.budget ? (
                      <div className="text-xl font-bold text-slate-900">${Number(p.budget).toLocaleString()}</div>
                    ) : (
                      <div className="text-sm text-slate-400">Open bid</div>
                    )}
                    <div className="text-xs text-slate-400 mt-0.5">{p.budget_type}</div>
                    <div className="mt-2 text-xs text-slate-400">{p.applicant_count} applicant{p.applicant_count !== 1 ? 's' : ''}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
