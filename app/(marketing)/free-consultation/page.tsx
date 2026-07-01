import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Case Review | WorkShield Employment Law",
  description:
    "Get a free, confidential employment law consultation. WorkShield handles wrongful termination, discrimination, harassment, wage theft, and more — in all 50 states. No fees unless we win.",
};

const states = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire",
  "New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio",
  "Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota",
  "Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia",
  "Wisconsin","Wyoming","Washington D.C.",
];

const issues = [
  "Wrongful Termination",
  "Race Discrimination",
  "Sex or Gender Discrimination",
  "Sexual Harassment",
  "Age Discrimination (40+)",
  "Disability Discrimination (ADA)",
  "Pregnancy Discrimination",
  "Religious Discrimination",
  "Wage & Hour Violations / Unpaid Overtime",
  "Whistleblower Retaliation",
  "FMLA / Medical Leave Violation",
  "Retaliation",
  "Non-Compete / Contract Issue",
  "Other Employment Issue",
];

export default function FreeConsultation() {
  return (
    <>
      <section
        style={{ backgroundColor: "var(--navy)", paddingTop: "4rem" }}
        className="py-24"
      >
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
          {/* Left */}
          <div>
            <p className="section-label mb-4">No Cost. No Obligation.</p>
            <h1 className="text-5xl md:text-6xl font-black uppercase text-white mb-6">
              Free Case <br />
              <span style={{ color: "var(--orange)" }}>Review.</span>
            </h1>
            <p className="text-white/70 text-lg leading-relaxed mb-8">
              Tell us what happened. A real employment attorney — licensed in your state — 
              will review your case and give you an honest assessment. Completely free. 
              Completely confidential.
            </p>

            <ul className="space-y-4 mb-10">
              {[
                "No fees unless we win — ever",
                "Confidential — your employer won't know",
                "Response within 24 hours",
                "Real attorneys, not intake paralegals",
                "Available in all 50 states + D.C.",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-white/80">
                  <span style={{ color: "var(--orange)" }} className="text-xl">✓</span>
                  {item}
                </li>
              ))}
            </ul>

            <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }} className="pt-8">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Or call us now</p>
              <a
                href="tel:18005550199"
                className="text-3xl font-black text-white hover:text-orange-400 transition-colors"
              >
                1-800-555-0199
              </a>
              <p className="text-white/40 text-sm mt-1">Available 24/7</p>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white p-10">
            <h2
              style={{ color: "var(--navy)" }}
              className="text-2xl font-black uppercase mb-2"
            >
              Start Your Free Case Review
            </h2>
            <p style={{ color: "var(--muted)" }} className="text-sm mb-8">
              Fill out the form below. We'll reach out within 24 hours.
            </p>

            <form className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                  State Where It Happened *
                </label>
                <select
                  required
                  defaultValue=""
                  className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                >
                  <option value="" disabled>Select your state</option>
                  {states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                  Type of Issue *
                </label>
                <select
                  required
                  defaultValue=""
                  className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                >
                  <option value="" disabled>Select the main issue</option>
                  {issues.map((issue) => (
                    <option key={issue}>{issue}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                  Are you still employed there?
                </label>
                <div className="flex gap-4">
                  {["Yes", "No"].map((opt) => (
                    <label key={opt} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="employed" value={opt} className="accent-orange-600" />
                      <span className="text-sm" style={{ color: "var(--text)" }}>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ color: "var(--text)" }} className="block text-xs font-bold uppercase tracking-wide mb-1">
                  Tell Us What Happened *
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="Briefly describe what happened. The more detail you provide, the better we can assess your case."
                  className="w-full border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full btn-primary text-center"
                style={{
                  border: "none",
                  cursor: "pointer",
                  padding: "16px",
                  fontSize: "0.875rem",
                }}
              >
                Submit My Free Case Review
              </button>
            </form>

            <p style={{ color: "var(--muted)" }} className="text-xs text-center mt-4">
              By submitting, you agree to be contacted by WorkShield. This submission does not create an attorney-client relationship.
              All information is kept strictly confidential.
            </p>
          </div>
        </div>
      </section>

      {/* Reassurance section */}
      <section style={{ backgroundColor: "var(--cream)" }} className="py-16">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-center">
            {[
              {
                icon: "🔒",
                title: "100% Confidential",
                body: "Your information is protected. Your employer will never know you reached out.",
              },
              {
                icon: "💰",
                title: "No Upfront Cost. Ever.",
                body: "We work on contingency. You pay nothing unless we win or settle your case.",
              },
              {
                icon: "⚡",
                title: "Fast Response",
                body: "A real attorney will review your case and respond within 24 hours — often same day.",
              },
            ].map((item) => (
              <div key={item.title}>
                <div className="text-4xl mb-4">{item.icon}</div>
                <h3
                  style={{ color: "var(--navy)" }}
                  className="font-black uppercase text-lg mb-3"
                >
                  {item.title}
                </h3>
                <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
