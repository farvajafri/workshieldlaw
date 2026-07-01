import Link from 'next/link';

const PRACTICE_AREAS = [
  'Tax Law', 'Criminal Defense', 'Estate Planning', 'Corporate',
  'Real Estate', 'Family Law', 'Employment', 'IP & Patents',
  'Civil Litigation', 'Bankruptcy', 'Immigration', 'Other',
];

const STATS = [
  { value: '500+', label: 'Vetted Attorneys' },
  { value: '48hr', label: 'Avg. Match Time' },
  { value: '98%', label: 'Satisfaction Rate' },
  { value: '50', label: 'States Covered' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Post Your Project',
    desc: 'Describe what you need — brief, memo, contract, research, discovery — set your deadline and budget.',
  },
  {
    step: '02',
    title: 'Get Matched',
    desc: 'We surface qualified freelance attorneys who fit your practice area and timeline. No sifting through hundreds of applicants.',
  },
  {
    step: '03',
    title: 'Review & Hire',
    desc: 'Review profiles, writing samples, and reviews. Select your attorney and get work done.',
  },
  {
    step: '04',
    title: 'Approve & Pay',
    desc: 'Funds held in escrow. Release payment only when you approve the final work product.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Maria T.',
    role: 'Solo Practitioner — Tax Law',
    quote: 'Matched me with exactly the right attorney within 24 hours. The interface is night and day compared to other platforms. Clean, fast, done.',
  },
  {
    name: 'James R.',
    role: 'Partner — Boutique Litigation Firm',
    quote: 'We use LexBridge for overflow work every month. The quality of attorneys is consistently excellent and the process is seamless.',
  },
  {
    name: 'Priya S.',
    role: 'Freelance Attorney — Corporate',
    quote: 'Finally a platform that treats freelance attorneys like professionals, not gig workers. Projects are clear, clients are serious.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <span className="text-xs font-bold text-white">LB</span>
            </div>
            <span className="text-lg font-bold text-slate-900">LexBridge</span>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <Link href="#how-it-works" className="text-sm text-slate-600 hover:text-slate-900">How It Works</Link>
            <Link href="#for-attorneys" className="text-sm text-slate-600 hover:text-slate-900">For Attorneys</Link>
            <Link href="#practice-areas" className="text-sm text-slate-600 hover:text-slate-900">Practice Areas</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/attorneys/sign-in" className="text-sm font-medium text-slate-700 hover:text-slate-900">
              Sign In
            </Link>
            <Link
              href="/attorneys/sign-up"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-6 py-28 text-white">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-sm text-indigo-300">
            ⚡ Matches delivered in under 48 hours
          </div>
          <h1 className="mb-6 text-5xl font-extrabold leading-tight tracking-tight md:text-6xl">
            The smarter way to <br />
            <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
              delegate legal work
            </span>
          </h1>
          <p className="mb-10 text-xl text-slate-300 max-w-2xl mx-auto">
            Post a project. Get matched with a vetted freelance attorney. Pay only when you approve the work.
            Built for law firms that want results, not bureaucracy.
          </p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/attorneys/sign-up?role=hiring"
              className="w-full sm:w-auto rounded-xl bg-indigo-600 px-8 py-4 text-base font-bold text-white shadow-lg hover:bg-indigo-500 transition-all hover:shadow-indigo-500/25"
            >
              Post a Project →
            </Link>
            <Link
              href="/attorneys/sign-up?role=freelance"
              className="w-full sm:w-auto rounded-xl border border-white/20 bg-white/10 px-8 py-4 text-base font-bold text-white backdrop-blur hover:bg-white/20 transition-all"
            >
              Find Work as an Attorney
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-slate-100 bg-slate-50 px-6 py-12">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-8 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-3xl font-extrabold text-indigo-600">{s.value}</div>
              <div className="mt-1 text-sm text-slate-500">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold text-slate-900 md:text-4xl">How LexBridge Works</h2>
            <p className="mt-4 text-lg text-slate-500">Four steps from project to delivered work product</p>
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="relative rounded-2xl border border-slate-100 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="mb-4 text-4xl font-extrabold text-indigo-100">{step.step}</div>
                <h3 className="mb-2 text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="text-sm leading-relaxed text-slate-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For Freelance Attorneys */}
      <section id="for-attorneys" className="bg-indigo-600 px-6 py-24 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-12 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="text-3xl font-bold md:text-4xl">Are you a freelance attorney?</h2>
              <p className="mt-4 text-lg text-indigo-200">
                Build your practice on your own terms. Browse projects that match your expertise, set your own rates, and work from anywhere.
              </p>
              <ul className="mt-8 space-y-4">
                {[
                  'Access to hundreds of law firms nationwide',
                  'Set your own rates — flat fee or hourly',
                  'Work on your schedule, from anywhere',
                  'Build your reputation with verified reviews',
                  'Get paid fast — escrow releases on approval',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500">
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                    <span className="text-indigo-100">{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/attorneys/sign-up?role=freelance"
                className="mt-10 inline-block rounded-xl bg-white px-8 py-4 text-base font-bold text-indigo-600 shadow-lg hover:bg-indigo-50 transition-colors"
              >
                Join as a Freelance Attorney →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {['Tax Law', 'Civil Litigation', 'Estate Planning', 'Corporate', 'Employment', 'Real Estate'].map((area) => (
                <div key={area} className="rounded-xl border border-indigo-500 bg-indigo-700/50 p-4 text-center text-sm font-medium text-white backdrop-blur">
                  {area}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Practice Areas */}
      <section id="practice-areas" className="px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-slate-900 md:text-4xl">All Practice Areas Covered</h2>
            <p className="mt-4 text-slate-500">From complex tax litigation to routine contract review</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {PRACTICE_AREAS.map((area) => (
              <div
                key={area}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors cursor-default"
              >
                {area}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-slate-900">What Attorneys Are Saying</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
                <div className="mb-4 flex text-yellow-400">
                  {'★★★★★'.split('').map((s, i) => <span key={i}>{s}</span>)}
                </div>
                <p className="mb-6 text-slate-600 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                <div>
                  <div className="font-semibold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-24">
        <div className="mx-auto max-w-3xl rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-900 p-12 text-center text-white shadow-2xl">
          <h2 className="text-3xl font-bold md:text-4xl">Ready to get started?</h2>
          <p className="mt-4 text-lg text-slate-300">Free to join. Post your first project in under 5 minutes.</p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/attorneys/sign-up?role=hiring"
              className="rounded-xl bg-indigo-600 px-8 py-4 text-base font-bold text-white hover:bg-indigo-500 transition-colors"
            >
              Post a Project →
            </Link>
            <Link
              href="/attorneys/sign-up?role=freelance"
              className="rounded-xl border border-white/30 px-8 py-4 text-base font-medium text-white hover:bg-white/10 transition-colors"
            >
              Join as a Freelance Attorney
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 px-6 py-8 text-center text-sm text-slate-400">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600">
            <span className="text-[10px] font-bold text-white">LB</span>
          </div>
          <span className="font-semibold text-slate-700">LexBridge</span>
        </div>
        <p>© {new Date().getFullYear()} LexBridge. All rights reserved.</p>
        <div className="mt-2 flex justify-center gap-6">
          <Link href="/privacy" className="hover:text-slate-600">Privacy</Link>
          <Link href="/terms" className="hover:text-slate-600">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
