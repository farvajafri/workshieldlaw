import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How We Win | WorkShield Employment Law",
  description:
    "WorkShield associates with licensed attorneys in every state to give you local expertise with national firepower. Free consultation, no fees unless we win.",
};

const steps = [
  {
    num: "01",
    title: "Free Consultation — No Commitment",
    desc: "Contact us through the website, by phone, or by email. A member of our team will review your situation, ask the right questions, and give you an honest assessment — at no charge.",
    detail:
      "We don't rush your consultation. We want to understand exactly what happened, what evidence exists, and what outcome you're looking for. Most consultations are 30–45 minutes.",
  },
  {
    num: "02",
    title: "We Match You with a State Attorney",
    desc: "Employment law is local. Your state attorney knows your state's courts, your state's laws, and the employers in your area.",
    detail:
      "WorkShield maintains a vetted network of employment attorneys across all 50 states and D.C. We match every client with the attorney best suited to their specific case and location — not just whoever is available.",
  },
  {
    num: "03",
    title: "Investigation & Case Building",
    desc: "Your attorney investigates your claim, gathers evidence, secures witnesses, and builds the strongest possible case on your behalf.",
    detail:
      "This includes reviewing your employment records, communications, performance reviews, HR complaints, and any documentation of discriminatory or unlawful conduct. We also research your employer's history of violations.",
  },
  {
    num: "04",
    title: "Demand & Negotiation",
    desc: "We send a formal demand letter to your employer. Most cases settle — but only when the terms are right for you.",
    detail:
      "We negotiate aggressively. We know what cases are worth and we don't accept low-ball offers. If your employer won't pay fairly, we take it to court.",
  },
  {
    num: "05",
    title: "Litigation, If Necessary",
    desc: "When employers won't settle fairly, we file suit. We don't bluff. We litigate.",
    detail:
      "Our attorneys are experienced litigators who have taken cases to trial. The threat of litigation alone often produces better settlements — and when it doesn't, we're ready to win in court.",
  },
  {
    num: "06",
    title: "You Get Paid",
    desc: "When we win — through settlement or verdict — you receive your compensation. We only collect our fee from the recovery.",
    detail:
      "Our contingency fee arrangement means you pay nothing unless we win. No hourly rates. No retainer. No risk. We only get paid when you do.",
  },
];

const faqs = [
  {
    q: "Do I have to pay anything upfront?",
    a: "No. WorkShield works on a contingency fee basis — we only collect a fee if we win or settle your case. Your consultation is always free.",
  },
  {
    q: "How long do employment law cases take?",
    a: "It depends on the complexity of the case and how your employer responds. Many cases settle in 3–12 months. Cases that go to trial can take 1–2 years. We'll give you an honest timeline estimate during your consultation.",
  },
  {
    q: "I'm still employed. Can I still file a claim?",
    a: "Yes — and you don't have to quit first. Many of our clients are still employed when they come to us. We handle your case confidentially and can advise you on how to document ongoing violations while still working.",
  },
  {
    q: "I signed an arbitration agreement. Does that matter?",
    a: "It may — but not always. Many arbitration clauses are unenforceable or don't cover the specific claims you have. We'll review your employment agreement during your consultation at no charge.",
  },
  {
    q: "What if I already filed an EEOC complaint?",
    a: "That's often a requirement before filing certain lawsuits. If you've already filed, we can step in and take your case from there. We work with EEOC right-to-sue letters regularly.",
  },
  {
    q: "What states do you cover?",
    a: "All 50 states and Washington D.C. We have affiliated attorneys licensed and practicing in every state.",
  },
];

export default function HowItWorks() {
  return (
    <>
      {/* HERO */}
      <section
        style={{ backgroundColor: "var(--navy)", paddingTop: "4rem" }}
        className="py-24"
      >
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="section-label mb-4">The Process</p>
          <h1 className="text-5xl md:text-6xl font-black uppercase text-white mb-6">
            How We Win
          </h1>
          <p className="text-white/70 text-xl max-w-2xl mx-auto">
            From your first call to your final check — here's exactly how WorkShield fights for you.
          </p>
        </div>
      </section>

      {/* STEPS */}
      <section style={{ backgroundColor: "var(--cream)" }} className="py-24">
        <div className="max-w-5xl mx-auto px-6">
          <div className="space-y-16">
            {steps.map((step, i) => (
              <div key={step.num} className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-2">
                  <div
                    style={{ color: "var(--orange)" }}
                    className="text-7xl font-black opacity-30 leading-none"
                  >
                    {step.num}
                  </div>
                </div>
                <div className="md:col-span-10">
                  <h2
                    style={{ color: "var(--navy)" }}
                    className="text-2xl font-black uppercase mb-3"
                  >
                    {step.title}
                  </h2>
                  <p style={{ color: "var(--text)" }} className="text-base font-medium mb-3">
                    {step.desc}
                  </p>
                  <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                    {step.detail}
                  </p>
                  {i < steps.length - 1 && (
                    <div
                      style={{ borderBottom: "1px solid #E5E7EB" }}
                      className="mt-12"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY NATIONWIDE NETWORK */}
      <section style={{ backgroundColor: "var(--navy)" }} className="py-20">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <p className="section-label mb-4">Our Difference</p>
          <h2 className="text-4xl font-black uppercase text-white mb-6">
            Why a National Network Works
          </h2>
          <p className="text-white/70 text-lg max-w-3xl mx-auto mb-12">
            Most employment firms are city-specific. Your case shouldn't be limited by geography.
            WorkShield pairs national oversight with local expertise — giving you the best of both.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            {[
              {
                title: "Local Expertise",
                body: "Your attorney knows your state's courts, local precedents, and how employers in your area typically respond to litigation.",
              },
              {
                title: "National Standards",
                body: "Every attorney in our network is vetted and held to the same standards. You get quality representation regardless of your state.",
              },
              {
                title: "Combined Resources",
                body: "Access to a national network means shared research, expert witnesses, and legal strategy that individual local firms can't match.",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  borderTop: "3px solid var(--orange)",
                }}
                className="p-6"
              >
                <h3 className="text-white font-black uppercase text-lg mb-3">{item.title}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section style={{ backgroundColor: "white" }} className="py-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="section-label mb-3">Got Questions</p>
            <h2
              style={{ color: "var(--navy)" }}
              className="text-4xl font-black uppercase"
            >
              Frequently Asked
            </h2>
          </div>

          <div className="space-y-6">
            {faqs.map((faq) => (
              <div
                key={faq.q}
                style={{ borderLeft: "3px solid var(--orange)" }}
                className="pl-6"
              >
                <h3
                  style={{ color: "var(--navy)" }}
                  className="font-black text-lg mb-2"
                >
                  {faq.q}
                </h3>
                <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ backgroundColor: "var(--orange)" }} className="py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-black uppercase text-white mb-4">
            Ready to get started?
          </h2>
          <p className="text-white/90 mb-8">
            Free consultation. No fees unless we win. Available in all 50 states.
          </p>
          <Link
            href="/free-consultation"
            style={{
              display: "inline-block",
              backgroundColor: "var(--navy)",
              color: "white",
              padding: "16px 40px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              textDecoration: "none",
            }}
          >
            Get My Free Consultation
          </Link>
        </div>
      </section>
    </>
  );
}
