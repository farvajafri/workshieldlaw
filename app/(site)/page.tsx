import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Landmark,
  Paperclip,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  FileText,
  Gavel,
  Lock,
  MapPin,
  MessageSquare,
  Repeat,
  ShieldCheck,
  Star,
  Video,
  Zap,
} from 'lucide-react';
import { Logo, TYPE_STYLE, btn, cn } from '@/components/ui';
import { ENGAGEMENT, PRACTICE_AREAS, type EngagementType } from '@/lib/constants';
import { getSession } from '@/lib/session';
import { paymentsEnabled, platformFeePercent } from '@/lib/config';

const TYPE_POINTS: Record<EngagementType, string[]> = {
  hearing: ['In person, video or telephonic', 'Instant book: first qualified attorney is hired', 'Appearance report and next date, in writing'],
  project: ['Briefs, memos, discovery, pleadings', 'Set a price or take proposals', 'Delivery, revision and approval in one place'],
  hourly: ['Open-ended or hard-to-scope work', 'Attorney logs time against the engagement', 'You approve each entry'],
  subscription: ['A fixed block of hours each month', 'Same attorney, every month', 'Usage tracked against the plan'],
};

function HeroMock() {
  const card = 'rounded-xl border border-white/10 bg-white p-4 text-slate-900 shadow-2xl shadow-black/30';
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className={cn(card, 'relative z-20')}>
        <div className="mb-2 flex items-center gap-1.5">
          <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', TYPE_STYLE.hearing.chip)}>
            <Gavel className="h-3.5 w-3.5" aria-hidden /> Hearing
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20">Tomorrow</span>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
            <Zap className="h-3 w-3 fill-current" aria-hidden /> Instant book
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-semibold">ALJ disability hearing coverage</div>
            <div className="text-xs text-slate-500">SSA disability hearing (ALJ) · Social Security Disability</div>
          </div>
          <div className="text-right">
            <div className="text-xl font-semibold">$175</div>
            <div className="text-[11px] text-slate-500">per appearance</div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-medium text-slate-900"><CalendarDays className="h-3.5 w-3.5 text-slate-400" aria-hidden />Tue · 9:30 AM CT</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden />Cook County, IL</span>
          <span className="inline-flex items-center gap-1"><Video className="h-3.5 w-3.5 text-slate-400" aria-hidden />Video</span>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500"><Lock className="h-3.5 w-3.5" aria-hidden /> Case details unlock on hire</span>
          <span className={btn('primary', 'sm')}>
            <Zap className="h-3.5 w-3.5 fill-current" aria-hidden /> Claim
          </span>
        </div>
      </div>
      <div className={cn(card, 'relative z-10 -mt-3 ml-8 mr-[-1.5rem] scale-[0.97] opacity-95')}>
        <div className="flex items-center justify-between">
          <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', TYPE_STYLE.project.chip)}>
            <FileText className="h-3.5 w-3.5" aria-hidden /> Project
          </span>
          <span className="text-sm font-semibold">$1,200 <span className="text-xs font-normal text-slate-500">flat</span></span>
        </div>
        <div className="mt-2 text-sm font-semibold">Opposition to motion for summary judgment</div>
        <div className="mt-1 text-xs text-slate-500">Civil Litigation · Due Friday · 4 proposals</div>
      </div>
      <div className={cn(card, 'relative -mt-3 ml-16 mr-[-3rem] scale-[0.94] opacity-90')}>
        <div className="flex items-center justify-between">
          <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset', TYPE_STYLE.subscription.chip)}>
            <Repeat className="h-3.5 w-3.5" aria-hidden /> Subscription
          </span>
          <span className="text-sm font-semibold">$2,400<span className="text-xs font-normal text-slate-500">/mo</span></span>
        </div>
        <div className="mt-2 text-sm font-semibold">Overflow PI litigation support</div>
        <div className="mt-1 text-xs text-slate-500">20 hrs/month · 6-month term</div>
      </div>
    </div>
  );
}

export default async function LandingPage() {
  const session = await getSession();
  const signedIn = Boolean(session);
  const payments = paymentsEnabled();
  const fee = platformFeePercent();

  return (
    <div className="bg-white">
      {/* Nav */}
      <header className="absolute inset-x-0 top-0 z-50">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/"><Logo dark /></Link>
          <div className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#how-it-works" className="hover:text-white">How it works</a>
            <a href="#hearings" className="hover:text-white">Hearing coverage</a>
            <a href="#engagements" className="hover:text-white">Projects &amp; subscriptions</a>
            <a href="#attorneys" className="hover:text-white">For attorneys</a>
          </div>
          <div className="flex items-center gap-3">
            {signedIn ? (
              <Link href="/dashboard" className={btn('primary', 'sm')}>Go to dashboard</Link>
            ) : (
              <>
                <Link href="/sign-in" className="text-sm font-semibold text-white/90 hover:text-white">Sign in</Link>
                <Link href="/sign-up" className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100">
                  Get started
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-950 pb-24 pt-36 text-white">
        <div className="pointer-events-none absolute -top-40 right-0 h-[600px] w-[600px] rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-amber-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Attorney-to-attorney marketplace
            </p>
            <h1 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Where lawyers hire <em className="text-indigo-300">lawyers.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              Coverage for tomorrow&rsquo;s hearing. A brief due Friday. Twenty hours a month of overflow help. Post it in minutes and a
              licensed attorney takes it from there.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href={signedIn ? '/post' : '/sign-up?role=hiring'} className={btn('primary', 'lg')}>
                Post work <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href={signedIn ? '/opportunities' : '/sign-up?role=freelance'}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10"
              >
                Find work
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-400" aria-hidden /> Free to sign up</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-400" aria-hidden /> One account to hire and work</span>
              <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-400" aria-hidden /> Client details sealed until hire</span>
            </div>
          </div>
          <HeroMock />
        </div>
      </section>

      {/* Engagement types */}
      <section id="engagements" className="scroll-mt-8 px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-indigo-600">Four ways to work</p>
            <h2 className="mt-2 font-display text-4xl tracking-tight text-slate-900 sm:text-5xl">Every kind of help a practice needs</h2>
            <p className="mt-4 text-lg text-slate-600">
              A thirty-minute status call and a six-month subscription shouldn&rsquo;t go through the same form. Each engagement type has its
              own workflow.
            </p>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(ENGAGEMENT) as EngagementType[]).map((t) => {
              const s = TYPE_STYLE[t];
              return (
                <div key={t} className="flex flex-col rounded-2xl border border-slate-200 p-6 transition hover:border-slate-300 hover:shadow-lg">
                  <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl', s.soft, s.text)}>
                    <s.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">{ENGAGEMENT[t].label}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{ENGAGEMENT[t].blurb}</p>
                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-5 text-sm text-slate-700">
                    {TYPE_POINTS[t].map((pt) => (
                      <li key={pt} className="flex gap-2">
                        <Check className={cn('mt-0.5 h-4 w-4 shrink-0', s.text)} aria-hidden />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Hearing spotlight */}
      <section id="hearings" className="scroll-mt-8 bg-slate-50 px-6 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-amber-600">Hearing coverage</p>
            <h2 className="mt-2 font-display text-4xl tracking-tight text-slate-900 sm:text-5xl">Covered in hours, not days</h2>
            <p className="mt-4 text-lg text-slate-600">
              Double-booked, out of town, or the docket moved? Post the appearance with a fee and turn on instant book. The first attorney
              licensed in that state who claims it is hired, with no back-and-forth.
            </p>
            <dl className="mt-10 space-y-6">
              {[
                { icon: Zap, title: 'Instant book', body: 'Set a fee and let a qualified attorney lock it in. Or turn it off and compare proposals.' },
                { icon: Lock, title: 'Sealed case details', body: 'Client names, case numbers and file links stay hidden until you hire.' },
                { icon: ClipboardList, title: 'Appearance reports', body: 'Outcome, rulings and the next court date, in writing, before you approve.' },
              ].map((f) => (
                <div key={f.title} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-amber-600 shadow-xs ring-1 ring-slate-200">
                    <f.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <dt className="font-semibold text-slate-900">{f.title}</dt>
                    <dd className="mt-1 text-sm text-slate-600">{f.body}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-semibold text-amber-700">Appearance report</div>
                <div className="mt-0.5 font-semibold text-slate-900">Status conference · Dept. 14</div>
              </div>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">Awaiting approval</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-700">
              Appeared at 8:30. Court continued the matter for defendant&rsquo;s responses to written discovery, due in 21 days. Judge
              indicated a motion to compel will be heard at the next date if responses are not served. Plaintiff&rsquo;s counsel requested a
              settlement conference; court will set one at the next appearance.
            </p>
            <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm">
              <span className="text-xs text-slate-500">Next court date</span>
              <div className="font-medium text-slate-900">Thursday, March 12</div>
            </div>
            <div className="mt-5 flex gap-2">
              <span className={btn('primary', 'sm')}><Check className="h-3.5 w-3.5" aria-hidden /> Approve &amp; complete</span>
              <span className={btn('secondary', 'sm')}>Request changes</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-8 px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center font-display text-4xl tracking-tight text-slate-900 sm:text-5xl">How it works</h2>
          <div className="mt-14 grid gap-6 lg:grid-cols-2">
            {[
              {
                who: 'When you need help',
                tone: 'text-indigo-600',
                steps: [
                  ['Post it', 'Choose hearing, project, hourly or subscription. Set the jurisdiction, timing and rate.'],
                  ['Hire', 'Instant-book a hearing, or compare proposals with ratings, admissions and practice areas.'],
                  ['Approve', 'Message in one thread, review reports, deliveries and time entries, then close it out and leave a review.'],
                ],
              },
              {
                who: 'When you want work',
                tone: 'text-emerald-600',
                steps: [
                  ['Build your profile', 'Your admissions, practice areas, rate, and the states where you cover hearings.'],
                  ['Claim or propose', 'Your feed is matched to where you’re licensed. Claim instant-book hearings in one click.'],
                  ['Deliver', 'File your appearance report or work product, log time, and build a track record of reviews.'],
                ],
              },
            ].map((col) => (
              <div key={col.who} className="rounded-2xl border border-slate-200 p-8">
                <h3 className={cn('text-sm font-semibold', col.tone)}>{col.who}</h3>
                <ol className="mt-6 space-y-6">
                  {col.steps.map(([title, body], i) => (
                    <li key={title} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">{i + 1}</span>
                      <div>
                        <div className="font-semibold text-slate-900">{title}</div>
                        <p className="mt-1 text-sm text-slate-600">{body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="bg-slate-950 px-6 py-24 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl tracking-tight sm:text-5xl">Built for how attorneys actually work</h2>
            <p className="mt-4 text-lg text-slate-400">Fast to post, easy to scan, and clear about what happens next.</p>
          </div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Clock, title: 'Time tracking built in', body: 'Hourly and subscription work logs time against the engagement. No spreadsheets.' },
              { icon: MessageSquare, title: 'One thread per engagement', body: 'Questions before you apply and the work afterward stay in one conversation.' },
              { icon: Repeat, title: 'Hire and work, one account', body: 'Switch between your hiring and working dashboards. No second login.' },
              { icon: BadgeCheck, title: 'Matched by licensure', body: 'Work is surfaced by bar admissions, hearing states and practice areas.' },
              { icon: Star, title: 'Two-way reviews', body: 'Both sides review each other, so reliable attorneys and good clients get noticed.' },
              { icon: ShieldCheck, title: 'Confidential by default', body: 'Posts are anonymized for browsing. Sensitive details go only to the attorney you hire.' },
              { icon: BadgeCheck, title: 'Bar-verified attorneys', body: 'Attorneys can have their bar admission checked, and you can open a posting to verified attorneys only.' },
              { icon: Paperclip, title: 'Documents in one place', body: 'Share notices and briefs with applicants, or only with the attorney you hire. Work product comes back the same way.' },
              payments
                ? { icon: Landmark, title: 'Payment held until it’s done', body: 'Fund flat-fee work and appearances at hire. It’s released to the attorney when you mark it complete.' }
                : { icon: Bell, title: 'Never miss a reply', body: 'Proposals, messages, deliveries and hearing reminders by email and in the app.' },
            ].map((f) => (
              <div key={f.title} className="bg-slate-950 p-8">
                <f.icon className="h-6 w-6 text-indigo-400" aria-hidden />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* For attorneys + practice areas */}
      <section id="attorneys" className="scroll-mt-8 px-6 py-24">
        <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-emerald-600">For attorneys taking work</p>
            <h2 className="mt-2 font-display text-4xl tracking-tight text-slate-900 sm:text-5xl">Your practice, your schedule</h2>
            <p className="mt-4 text-lg text-slate-600">
              Fill open hours with appearances near you, take on projects in your practice area, or join a firm on a monthly subscription
              for steady work.
            </p>
            <Link href={signedIn ? '/opportunities' : '/sign-up?role=freelance'} className={cn(btn('dark', 'lg'), 'mt-8')}>
              Start finding work <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-500">Practice areas on LexBridge</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {PRACTICE_AREAS.filter((a) => a !== 'Other').map((a) => (
                <span key={a} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700">{a}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-100 bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center font-display text-4xl tracking-tight text-slate-900">Questions</h2>
          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {[
              ['Who can join?', 'Licensed attorneys. Posters can see each attorney’s admissions, practice areas, experience and reviews before hiring.'],
              ['Can I both hire and take work?', 'Yes. Every account can post and apply. Your dashboard has a Hiring view and a Working view.'],
              ['How is client information protected?', 'Public listings carry only what an attorney needs to decide. Anything you put in the confidential section is shown only to the attorney you hire.'],
              ['How does instant book work?', 'For hearings, you set the fee. The first attorney who claims it, confirming licensure, no conflicts and availability, is hired immediately and the case details unlock.'],
              ...(payments
                ? [
                    [
                      'How does payment work?',
                      `Through Stripe. Flat-fee work and appearances are funded when you hire, held by LexBridge, and released to the attorney when you mark the work complete. Approved hourly time is paid as you go, and subscriptions bill monthly.${
                        fee > 0 ? ` The hiring attorney pays a ${fee}% service fee on top; the attorney doing the work receives their full rate.` : ''
                      }`,
                    ],
                  ]
                : []),
              ['What about professional responsibility rules?', 'Each attorney is responsible for licensure, conflicts, supervision, client consent and any fee-division rules in their jurisdiction. LexBridge is not a law firm and does not give legal advice.'],
            ].map(([q, a]) => (
              <details key={q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-slate-900">
                  {q}
                  <span className="ml-4 text-slate-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-24">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-indigo-600 px-8 py-16 text-center text-white">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative font-display text-4xl tracking-tight sm:text-5xl">Get your next hearing covered</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-indigo-100">Post in under five minutes. Free to sign up.</p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href={signedIn ? '/post?type=hearing' : '/sign-up?role=hiring'} className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-indigo-700 hover:bg-indigo-50">
              <Gavel className="h-4 w-4" aria-hidden /> Post a hearing
            </Link>
            <Link href={signedIn ? '/post' : '/sign-up?role=hiring'} className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 px-6 py-3 font-semibold text-white hover:bg-white/10">
              Post a project
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p className="max-w-xl text-xs leading-relaxed text-slate-500">
            LexBridge is a marketplace connecting licensed attorneys. It is not a law firm, does not provide legal advice, and does not
            create attorney–client relationships.
          </p>
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} LexBridge</p>
        </div>
      </footer>
    </div>
  );
}
