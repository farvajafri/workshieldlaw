import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About WorkShield | National Employment Law Network",
  description:
    "WorkShield is a national employment law network with affiliated attorneys in all 50 states. We fight for workers — no fees unless we win.",
};

const values = [
  {
    icon: "⚖️",
    title: "Workers First. Always.",
    body: "Every decision we make is guided by one question: what's best for our client? Not the firm. Not the settlement timeline. The worker.",
  },
  {
    icon: "🌎",
    title: "Truly Nationwide",
    body: "We built WorkShield because geography shouldn't determine the quality of your legal representation. Whether you're in Montana or Manhattan, you deserve aggressive advocacy.",
  },
  {
    icon: "🔍",
    title: "Honest Assessments",
    body: "We tell you the truth — even when it's not what you want to hear. We won't take a case we don't believe in, and we won't inflate your expectations.",
  },
  {
    icon: "💪",
    title: "We Don't Settle Short",
    body: "We know what cases are worth. We don't accept low-ball offers to close cases quickly. We fight until you're made whole.",
  },
];

export default function About() {
  return (
    <>
      {/* HERO */}
      <section
        style={{ backgroundColor: "var(--navy)", paddingTop: "4rem" }}
        className="py-24"
      >
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="section-label mb-4">Who We Are</p>
          <h1 className="text-5xl md:text-6xl font-black uppercase text-white mb-6">
            About WorkShield
          </h1>
          <p className="text-white/70 text-xl max-w-2xl mx-auto">
            A national network built on a simple belief: every worker deserves a fighter.
          </p>
        </div>
      </section>

      {/* MISSION */}
      <section style={{ backgroundColor: "white" }} className="py-24">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          <div>
            <p className="section-label mb-4">Our Mission</p>
            <h2
              style={{ color: "var(--navy)" }}
              className="text-4xl font-black uppercase mb-6"
            >
              Built for Workers. <br />Built for the Fight.
            </h2>
            <p style={{ color: "var(--muted)" }} className="text-base leading-relaxed mb-4">
              WorkShield was built on a frustration: too many workers couldn't access quality 
              employment attorneys because they lived in the wrong city, couldn't afford hourly 
              rates, or didn't know their rights.
            </p>
            <p style={{ color: "var(--muted)" }} className="text-base leading-relaxed mb-4">
              We built a national network of employment attorneys — vetted, experienced, and 
              bound to the same high standard — in every state. When you come to WorkShield, 
              you get a local attorney who knows your state's laws AND the support of a 
              national organization behind them.
            </p>
            <p style={{ color: "var(--muted)" }} className="text-base leading-relaxed">
              No hourly rates. No upfront costs. No risk. We only get paid when you do. 
              That's how employment law should work — aligned with you, not against you.
            </p>
          </div>

          <div
            style={{ backgroundColor: "var(--navy)" }}
            className="p-10"
          >
            <div className="grid grid-cols-2 gap-8">
              {[
                { value: "50+", label: "States Covered" },
                { value: "10,000+", label: "Cases Handled" },
                { value: "$500M+", label: "Recovered" },
                { value: "100%", label: "Contingency" },
              ].map((s) => (
                <div key={s.label}>
                  <div
                    style={{ color: "var(--orange)" }}
                    className="text-4xl font-black mb-1"
                  >
                    {s.value}
                  </div>
                  <div className="text-white/60 text-xs uppercase tracking-widest">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section style={{ backgroundColor: "var(--cream)" }} className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <p className="section-label mb-3">What Drives Us</p>
            <h2 style={{ color: "var(--navy)" }} className="text-4xl font-black uppercase">
              Our Values
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((v) => (
              <div key={v.title} className="bg-white p-8">
                <div className="text-3xl mb-4">{v.icon}</div>
                <h3
                  style={{ color: "var(--navy)" }}
                  className="font-black uppercase text-lg mb-3"
                >
                  {v.title}
                </h3>
                <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                  {v.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* THE MODEL */}
      <section style={{ backgroundColor: "var(--navy)" }} className="py-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <p className="section-label mb-4">How We Work</p>
            <h2 className="text-4xl font-black uppercase text-white mb-6">
              The WorkShield Network
            </h2>
            <p className="text-white/70 text-lg">
              We're not a traditional law firm. We're something better.
            </p>
          </div>

          <div className="space-y-6">
            {[
              {
                title: "National Intake & Case Assessment",
                body: "When you contact WorkShield, our national team reviews your case, assesses its strength, and determines the right legal path forward.",
              },
              {
                title: "State-Licensed Attorney Matching",
                body: "We match every client with a licensed employment attorney in their state — someone who knows local courts, local precedents, and local employers.",
              },
              {
                title: "National Support & Resources",
                body: "Your local attorney has access to WorkShield's national research library, expert witness network, and strategy resources — giving them the firepower of a national firm.",
              },
              {
                title: "One Point of Contact",
                body: "You never get passed around. Your attorney handles your case. WorkShield coordinates the rest. You stay informed at every step.",
              },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  borderLeft: "3px solid var(--orange)",
                }}
                className="p-6"
              >
                <h3 className="text-white font-black uppercase mb-2">{item.title}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ backgroundColor: "var(--orange)" }} className="py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-black uppercase text-white mb-4">
            Ready to fight back?
          </h2>
          <p className="text-white/90 mb-8">
            Free consultation. No fees unless we win. All 50 states.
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
            Get Free Consultation
          </Link>
        </div>
      </section>
    </>
  );
}
