'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const PRACTICE_AREAS = [
  'Tax Law', 'Criminal Defense', 'Estate Planning', 'Corporate',
  'Real Estate', 'Family Law', 'Employment', 'IP & Patents',
  'Civil Litigation', 'Bankruptcy', 'Immigration', 'Other',
];

const PROJECT_TYPES = [
  { value: 'brief', label: '📄 Brief / Motion' },
  { value: 'memo', label: '📋 Legal Memo' },
  { value: 'contract', label: '📝 Contract / Agreement' },
  { value: 'research', label: '🔍 Legal Research' },
  { value: 'discovery', label: '📂 Discovery / Pleadings' },
  { value: 'appeal', label: '⚖️ Appellate Work' },
  { value: 'other', label: '🗂️ Other' },
];

export default function PostProjectPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    practiceArea: '',
    projectType: '',
    deadline: '',
    budget: '',
    budgetType: 'flat',
    notes: '',
  });

  function update(field: string, val: string) {
    setForm((f) => ({ ...f, [field]: val }));
  }

  async function handleSubmit() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || 'Failed to post project');
      }
      const data = await res.json();
      router.push(`/attorneys/dashboard?posted=${data.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <header className="border-b border-slate-100 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/attorneys/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <span className="text-xs font-bold text-white">LB</span>
            </div>
            <span className="font-bold text-slate-900">LexBridge</span>
          </Link>
          <span className="text-sm text-slate-500">Post a Project</span>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-10">
        {/* Progress */}
        <div className="mb-8 flex items-center gap-3">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-3">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all ${
                  s < step ? 'bg-green-500 text-white' :
                  s === step ? 'bg-indigo-600 text-white' :
                  'bg-slate-200 text-slate-500'
                }`}
              >
                {s < step ? '✓' : s}
              </div>
              <span className={`text-sm ${s === step ? 'font-semibold text-slate-900' : 'text-slate-400'}`}>
                {s === 1 ? 'Project Details' : s === 2 ? 'Timeline & Budget' : 'Review & Post'}
              </span>
              {s < 3 && <div className="h-px w-8 bg-slate-200" />}
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-1 text-xl font-bold text-slate-900">What do you need done?</h2>
            <p className="mb-6 text-sm text-slate-500">Be specific — better descriptions attract better attorneys.</p>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Project Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="e.g., Draft MSJ Opposition for Employment Case"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Practice Area *</label>
                <div className="grid grid-cols-3 gap-2">
                  {PRACTICE_AREAS.map((pa) => (
                    <button
                      key={pa}
                      type="button"
                      onClick={() => update('practiceArea', pa)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                        form.practiceArea === pa
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                      }`}
                    >
                      {pa}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Project Type *</label>
                <div className="grid grid-cols-2 gap-2">
                  {PROJECT_TYPES.map((pt) => (
                    <button
                      key={pt.value}
                      type="button"
                      onClick={() => update('projectType', pt.value)}
                      className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                        form.projectType === pt.value
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Description *</label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  placeholder="Describe the project in detail. Include relevant facts, legal issues, jurisdiction, what you need drafted, and any specific requirements..."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={() => {
                  if (!form.title || !form.practiceArea || !form.projectType || !form.description) {
                    setError('Please fill in all required fields.');
                    return;
                  }
                  setError('');
                  setStep(2);
                }}
                className="rounded-xl bg-indigo-600 px-8 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                Next: Timeline & Budget →
              </button>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <h2 className="mb-1 text-xl font-bold text-slate-900">Timeline & Budget</h2>
            <p className="mb-6 text-sm text-slate-500">Set your deadline and what you&apos;re willing to pay.</p>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => update('deadline', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Rate Type</label>
                <div className="flex gap-3">
                  {[
                    { value: 'flat', label: 'Flat Fee' },
                    { value: 'hourly', label: 'Hourly Rate' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => update('budgetType', opt.value)}
                      className={`flex-1 rounded-xl border py-3 text-sm font-medium transition-all ${
                        form.budgetType === opt.value
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  {form.budgetType === 'flat' ? 'Flat Fee ($)' : 'Hourly Rate ($/hr)'}
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.budget}
                    onChange={(e) => update('budget', e.target.value)}
                    placeholder={form.budgetType === 'flat' ? '500.00' : '150.00'}
                    className="w-full rounded-xl border border-slate-200 pl-8 pr-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Additional Notes</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => update('notes', e.target.value)}
                  placeholder="Anything else attorneys should know — jurisdiction specifics, your firm's style guide, preferred communication method, etc."
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <button onClick={() => setStep(1)} className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                ← Back
              </button>
              <button
                onClick={() => { setError(''); setStep(3); }}
                className="rounded-xl bg-indigo-600 px-8 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors"
              >
                Next: Review →
              </button>
            </div>
          </div>
        )}

        {/* Step 3 — Review */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <h2 className="mb-6 text-xl font-bold text-slate-900">Review Your Project</h2>

              <dl className="space-y-4 text-sm">
                {[
                  { label: 'Title', value: form.title },
                  { label: 'Practice Area', value: form.practiceArea },
                  { label: 'Project Type', value: PROJECT_TYPES.find(p => p.value === form.projectType)?.label || form.projectType },
                  { label: 'Deadline', value: form.deadline || 'Flexible' },
                  { label: 'Budget', value: form.budget ? `$${form.budget} (${form.budgetType})` : 'Open to proposals' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex gap-4">
                    <dt className="w-32 shrink-0 font-medium text-slate-500">{label}</dt>
                    <dd className="text-slate-900">{value}</dd>
                  </div>
                ))}
                <div>
                  <dt className="font-medium text-slate-500 mb-2">Description</dt>
                  <dd className="rounded-xl bg-slate-50 p-4 text-slate-700 leading-relaxed">{form.description}</dd>
                </div>
                {form.notes && (
                  <div>
                    <dt className="font-medium text-slate-500 mb-2">Notes</dt>
                    <dd className="text-slate-700">{form.notes}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-6 py-4 text-sm text-indigo-700">
              ✓ Your project will be immediately visible to qualified freelance attorneys who will apply to work with you.
            </div>

            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                ← Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="rounded-xl bg-indigo-600 px-10 py-3 text-sm font-bold text-white hover:bg-indigo-500 transition-colors disabled:opacity-50 shadow-lg"
              >
                {loading ? 'Posting...' : '🚀 Post Project'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
