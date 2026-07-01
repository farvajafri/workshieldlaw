import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Practice Areas | WorkShield Employment Law",
  description:
    "WorkShield handles wrongful termination, discrimination, sexual harassment, wage theft, FMLA violations, whistleblower retaliation, ADA claims, and more — in all 50 states.",
};

const areas = [
  {
    icon: "⚖️",
    title: "Wrongful Termination",
    summary: "Fired for an illegal reason? Retaliated against for reporting misconduct?",
    details: [
      "Terminated for reporting safety violations or fraud",
      "Fired after filing an HR complaint",
      "Laid off in violation of an employment contract",
      "Dismissed based on race, gender, age, or disability",
      "Fired after taking FMLA or disability leave",
    ],
  },
  {
    icon: "🚫",
    title: "Workplace Discrimination",
    summary: "Federal and state law prohibit discrimination based on protected characteristics.",
    details: [
      "Race, color, or national origin (Title VII)",
      "Sex and gender identity (Title VII, Title IX)",
      "Age discrimination (ADEA — workers 40+)",
      "Disability discrimination (ADA, Rehabilitation Act)",
      "Religious discrimination",
      "Pregnancy discrimination",
    ],
  },
  {
    icon: "🛡️",
    title: "Sexual Harassment",
    summary: "No one should endure a hostile work environment or quid pro quo harassment.",
    details: [
      "Unwanted sexual advances or comments",
      "Hostile work environment based on sex",
      "Quid pro quo (promotions or job security tied to sexual favors)",
      "Retaliation for reporting harassment",
      "Same-sex harassment and LGBTQ+ workplace discrimination",
    ],
  },
  {
    icon: "💰",
    title: "Wage & Hour Violations",
    summary: "You worked for it. If you didn't get paid, we'll fight to recover every dollar.",
    details: [
      "Unpaid overtime (FLSA violations)",
      "Minimum wage violations",
      "Employee misclassification (worker vs. independent contractor)",
      "Tip theft and illegal deductions",
      "Off-the-clock work and meal break violations",
    ],
  },
  {
    icon: "📢",
    title: "Whistleblower Protection",
    summary: "Federal and state law protect workers who report illegal activity.",
    details: [
      "Reporting fraud, waste, or safety violations",
      "SEC whistleblower claims (financial fraud)",
      "OSHA whistleblower protections",
      "False Claims Act / qui tam lawsuits",
      "State whistleblower laws in all 50 states",
    ],
  },
  {
    icon: "🏥",
    title: "FMLA & Medical Leave",
    summary: "Your employer cannot punish you for taking legally protected leave.",
    details: [
      "Denied FMLA leave you were entitled to",
      "Fired or demoted for taking medical leave",
      "Interference with FMLA rights",
      "Retaliation after returning from leave",
      "State family leave laws (many exceed federal protections)",
    ],
  },
  {
    icon: "♿",
    title: "Disability Rights (ADA)",
    summary: "Employers must provide reasonable accommodations — and most fight it.",
    details: [
      "Denied reasonable accommodation for a disability",
      "Fired because of a disability",
      "Failure to engage in the interactive process",
      "Mental health conditions and accommodations",
      "Return-to-work issues after medical leave",
    ],
  },
  {
    icon: "🔄",
    title: "Workplace Retaliation",
    summary: "Punished for doing the right thing? That's retaliation — and it's illegal.",
    details: [
      "Demotion after filing a discrimination complaint",
      "Hostile treatment after reporting harassment",
      "Negative performance reviews after protected activity",
      "Reduction in hours or pay after a complaint",
      "Termination for asserting your legal rights",
    ],
  },
  {
    icon: "📄",
    title: "Non-Compete & Employment Contracts",
    summary: "Overly broad non-competes and illegal contract terms can be challenged.",
    details: [
      "Enforceability of non-compete agreements",
      "Non-solicitation clause review and challenges",
      "Severance agreement negotiation",
      "Breach of employment contract claims",
      "Executive compensation disputes",
    ],
  },
];

export default function PracticeAreas() {
  return (
    <>
      {/* PAGE HERO */}
      <section
        style={{ backgroundColor: "var(--navy)", paddingTop: "4rem" }}
        className="py-24"
      >
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="section-label mb-4">What We Handle</p>
          <h1 className="text-5xl md:text-6xl font-black uppercase text-white mb-6">
            Practice Areas
          </h1>
          <p className="text-white/70 text-xl max-w-2xl mx-auto">
            If your employer violated your rights, there's a law against it.
            We know every one of them — in every state.
          </p>
        </div>
      </section>

      {/* AREAS */}
      <section style={{ backgroundColor: "white" }} className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {areas.map((area) => (
              <div
                key={area.title}
                style={{ borderLeft: "4px solid var(--orange)" }}
                className="p-8 bg-gray-50"
              >
                <div className="text-3xl mb-3">{area.icon}</div>
                <h2
                  style={{ color: "var(--navy)" }}
                  className="text-2xl font-black uppercase mb-2"
                >
                  {area.title}
                </h2>
                <p style={{ color: "var(--muted)" }} className="text-sm mb-4">
                  {area.summary}
                </p>
                <ul className="space-y-2">
                  {area.details.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-sm" style={{ color: "var(--text)" }}>
                      <span style={{ color: "var(--orange)" }} className="shrink-0 mt-0.5">→</span>
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ backgroundColor: "var(--orange)" }} className="py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-black uppercase text-white mb-4">
            Not sure if you have a case?
          </h2>
          <p className="text-white/90 mb-8">
            Tell us what happened. Our team reviews every case for free — no obligation, no spam.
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
            Get Free Case Review
          </Link>
        </div>
      </section>
    </>
  );
}
