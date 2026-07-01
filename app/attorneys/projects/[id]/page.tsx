'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/lib/auth-client';

const PROJECT_TYPE_LABELS: Record<string, string> = {
  brief: 'Brief / Motion', memo: 'Legal Memo', contract: 'Contract',
  research: 'Research', discovery: 'Discovery', appeal: 'Appellate', other: 'Other',
};

export default function ProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [project, setProject] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [proposedRate, setProposedRate] = useState('');
  const [rateType, setRateType] = useState('flat');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const user = session?.user as any;
  const isOwner = project?.client_id === user?.id;
  const isFreelance = user?.role === 'freelance';

  useEffect(() => {
    async function load() {
      try {
        const [pRes, aRes] = await Promise.all([
          fetch(`/api/projects/${id}`),
          fetch(`/api/applications?project_id=${id}`),
        ]);
        if (pRes.ok) setProject(await pRes.json());
        if (aRes.ok) setApplications(await aRes.json());
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  async function handleApply() {
    setApplying(true);
    setError('');
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: id, coverLetter, proposedRate, rateType }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to apply');
      }
      setSuccess('Application submitted! The firm will review and contact you.');
      setShowApplyForm(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setApplying(false);
    }
  }

  async function handleAccept(appId: string, freelancerId: string) {
    try {
      await fetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'accepted' }),
      });
      await fetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'matched' }),
      });
      setProject((p: any) => ({ ...p, status: 'matched' }));
      setApplications(prev => prev.map(a => ({
        ...a,
        status: a.id === appId ? 'accepted' : a.status === 'pending' ? 'rejected' : a.status
      })));
    } catch (err: any) {
      setError(err.message);
    }
  }

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-slate-400">Loading...</div>
    </div>
  );

  if (!project) return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-slate-600">Project not found.</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-100 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/attorneys/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <span className="text-xs font-bold text-white">LB</span>
            </div>
            <span className="font-bold text-slate-900">LexBridge</span>
          </Link>
          <button onClick={() => router.back()} className="text-sm text-slate-500 hover:text-slate-700">
            ← Back
          </button>
        </div>
      </nav>

      <div className="mx-auto max-w-5xl px-6 py-8">
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
        )}
        {success && (
          <div className="mb-6 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">{success}</div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-8">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">{project.title}</h1>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                      {project.practice_area}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                      {PROJECT_TYPE_LABELS[project.project_type] || project.project_type}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                      project.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {project.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="prose prose-slate prose-sm max-w-none">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Project Description</h3>
                <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{project.description}</p>
              </div>

              {project.notes && (
                <div className="mt-6 rounded-xl bg-slate-50 border border-slate-100 p-4">
                  <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Additional Notes</h3>
                  <p className="text-sm text-slate-600">{project.notes}</p>
                </div>
              )}
            </div>

            {/* Apply Form */}
            {isFreelance && project.status === 'open' && !success && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                {!showApplyForm ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900">Interested in this project?</h3>
                      <p className="text-sm text-slate-500 mt-0.5">Submit your application to the firm.</p>
                    </div>
                    <button
                      onClick={() => setShowApplyForm(true)}
                      className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
                    >
                      Apply Now →
                    </button>
                  </div>
                ) : (
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-4">Your Application</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Cover Letter</label>
                        <textarea
                          rows={5}
                          value={coverLetter}
                          onChange={(e) => setCoverLetter(e.target.value)}
                          placeholder="Briefly describe your relevant experience, why you're a good fit, and your approach to this project..."
                          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Your Rate ($)</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                            <input
                              type="number"
                              value={proposedRate}
                              onChange={(e) => setProposedRate(e.target.value)}
                              placeholder="500"
                              className="w-full rounded-xl border border-slate-200 pl-7 pr-3 py-3 text-sm focus:border-indigo-500 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1.5">Rate Type</label>
                          <select
                            value={rateType}
                            onChange={(e) => setRateType(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="flat">Flat Fee</option>
                            <option value="hourly">Hourly</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <button onClick={handleApply} disabled={applying}
                          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition-colors">
                          {applying ? 'Submitting...' : 'Submit Application'}
                        </button>
                        <button onClick={() => setShowApplyForm(false)}
                          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Applications — owner view */}
            {isOwner && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-semibold text-slate-900 mb-4">
                  Applications ({applications.length})
                </h3>
                {applications.length === 0 ? (
                  <p className="text-slate-400 text-sm">No applications yet. Check back soon.</p>
                ) : (
                  <div className="space-y-4">
                    {applications.map((a) => (
                      <div key={a.id} className={`rounded-xl border p-5 ${a.status === 'accepted' ? 'border-green-200 bg-green-50' : 'border-slate-200'}`}>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-slate-900">{a.first_name} {a.last_name}</span>
                              {a.bar_state && <span className="text-xs text-slate-500">· Barred in {a.bar_state}</span>}
                              {a.years_experience && <span className="text-xs text-slate-500">· {a.years_experience} yrs exp.</span>}
                            </div>
                            {a.law_school && <p className="text-xs text-slate-400 mb-2">{a.law_school}</p>}
                            {a.cover_letter && <p className="text-sm text-slate-600 leading-relaxed">{a.cover_letter}</p>}
                            {a.proposed_rate && (
                              <p className="text-sm font-semibold text-indigo-600 mt-2">
                                ${a.proposed_rate} {a.rate_type}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              a.status === 'accepted' ? 'bg-green-100 text-green-700' :
                              a.status === 'rejected' ? 'bg-red-100 text-red-500' :
                              'bg-yellow-100 text-yellow-700'
                            }`}>
                              {a.status}
                            </span>
                            {a.status === 'pending' && project.status === 'open' && (
                              <button
                                onClick={() => handleAccept(a.id, a.freelancer_id)}
                                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
                              >
                                Accept →
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Project Details</h3>
              <dl className="space-y-3 text-sm">
                {[
                  { label: 'Posted by', value: project.firm_name || `${project.first_name} ${project.last_name}` },
                  { label: 'Deadline', value: project.deadline ? new Date(project.deadline + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Flexible' },
                  { label: 'Budget', value: project.budget ? `$${Number(project.budget).toLocaleString()} (${project.budget_type})` : 'Open to proposals' },
                  { label: 'Applicants', value: String(project.applicant_count) },
                  { label: 'Posted', value: new Date(project.created_at).toLocaleDateString() },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs font-medium text-slate-400 uppercase">{label}</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5 text-sm text-indigo-700">
              <div className="font-semibold mb-1">🔒 Secure & Confidential</div>
              <p className="text-indigo-600 text-xs leading-relaxed">
                All projects are protected by confidentiality agreements. Your information is only shared with matched attorneys.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
