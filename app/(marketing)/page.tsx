import Link from "next/link";

const stats = [
  { value: "All 50", label: "States Covered" },
  { value: "$500M+", label: "Recovered for Workers" },
  { value: "10,000+", label: "Cases Handled" },
  { value: "No Fee", label: "Unless We Win" },
];

const practiceAreas = [
  {
    icon: "⚖️",
    title: "Wrongful Termination",
    desc: "Fired without cause? Retaliated against? We hold employers accountable.",
  },
  {
    icon: "🚫",
    title: "Workplace Discrimination",
    desc: "Race, gender, age, religion, national origin — no form of discrimination is acceptable.",
  },
  {
    icon: "🛡️",
    title: "Sexual Harassment",
    desc: "Hostile work environments and quid pro quo harassment have no place in any workplace.",
  },
  {
    icon: "💰",
    title: "Wage & Hour Violations",
    desc: "Unpaid overtime, misclassification, stolen wages — you earned it, we'll fight for it.",
  },
  {
    icon: "📢",
    title: "Whistleblower Protection",
    desc: "Retaliated against for speaking up? Federal and state law protects you. We enforce it.",
  },
  {
    icon: "🏥",
    title: "FMLA / Medical Leave",
    desc: "Denied leave or punished for taking it? Your rights under FMLA are clear.",
  },
  {
    icon: "♿",
    title: "Disability Rights (ADA)",
    desc: "Employers must provide reasonable accommodations. When they don't, we step in.",
  },
  {
    icon: "🔄",
    title: "Retaliation",
    desc: "Punished for filing a complaint or asserting your rights? That's illegal. We'll prove it.",
  },
];

const steps = [
  {
    num: "01",
    title: "Free Consultation",
    desc: "Tell us what happened. A member of our team reviews every case at no cost to you.",
  },
  {
    num: "02",
    title: "We Build Your Case",
    desc: "Our network of attorneys — local in your state — investigates, gathers evidence, and builds your strongest case.",
  },
  {
    num: "03",
    title: "We Fight & Win",
    desc: "We negotiate aggressively, litigate when necessary, and don't stop until you're made whole.",
  },
];

const testimonials = [
  {
    quote:
      "WorkShield took on my wrongful termination case when no one else would. They fought hard and got me a settlement that changed my life.",
    name: "M.T.",
    state: "Texas",
    result: "Wrongful Termination — $280,000 Settlement",
  },
  {
    quote:
      "I was terrified to speak up. My attorney from WorkShield made me feel safe every step of the way. They won my case.",
    name: "J.R.",
    state: "California",
    result: "Sexual Harassment — $175,000 Settlement",
  },
  {
    quote:
      "Three years of unpaid overtime. WorkShield got me every penny back plus damages. The process was easier than I expected.",
    name: "D.W.",
    state: "Florida",
    result: "Wage Theft — $94,000 Recovered",
  },
];

export default function Home() {
  return (
    <>
      {/* HERO */}
      <section
        style={{ backgroundColor: "var(--cream)", paddingTop: "4rem" }}
        className="min-h-screen flex items-center"
      >
        <div className="max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="section-label mb-4">Employment Law · All 50 States</p>
            <h1
              style={{ color: "var(--navy)", lineHeight: 1.05 }}
              className="text-6xl md:text-7xl font-black uppercase mb-8"
            >
              We Fight.
              <br />
              We Protect.
              <br />
              <span style={{ color: "var(--orange)" }}>We Win.</span>
            </h1>
            <p style={{ color: "#4B5563" }} className="text-xl leading-relaxed mb-10 max-w-lg">
              WorkShield is a national network of employment attorneys dedicated to one thing: 
              making sure your employer doesn't get away with it. We take cases in every state.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/free-consultation" className="btn-primary text-center">
                Get Free Consultation
              </Link>
              <Link
                href="/how-it-works"
                style={{
                  display: "inline-block",
                  border: "2px solid var(--navy)",
                  color: "var(--navy)",
                  padding: "14px 32px",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  textDecoration: "none",
                  transition: "all 0.2s",
                }}
                className="text-center hover:bg-[var(--navy)] hover:text-white"
              >
                How We Win
              </Link>
            </div>
            <p style={{ color: "var(--muted)" }} className="text-sm mt-6">
              ✓ No fees unless we win &nbsp;&nbsp; ✓ Confidential &nbsp;&nbsp; ✓ Nationwide
            </p>
          </div>

          {/* Right — Quick intake card */}
          <div className="bg-white shadow-2xl p-10 rounded-sm">
            <h2
              style={{ color: "var(--navy)" }}
              className="text-2xl font-black uppercase mb-2"
            >
              Has your employer wronged you?
            </h2>
            <p style={{ color: "var(--muted)" }} className="text-sm mb-6">
              Tell us what happened. A real attorney reviews every submission — free and confidential.
            </p>

            <form className="flex flex-col gap-4">
              <input
                type="text"
                placeholder="Your Name"
                className="border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-orange-500"
                style={{ borderColor: "#E5E7EB" }}
              />
              <input
                type="tel"
                placeholder="Phone Number"
                className="border border-gray-200 px-4 py-3 text-sm focus:outline-none"
              />
              <input
                type="email"
                placeholder="Email Address"
                className="border border-gray-200 px-4 py-3 text-sm focus:outline-none"
              />
              <select
                className="border border-gray-200 px-4 py-3 text-sm focus:outline-none text-gray-500"
                defaultValue=""
              >
                <option value="" disabled>
                  What happened?
                </option>
                <option>Wrongful Termination</option>
                <option>Workplace Discrimination</option>
                <option>Sexual Harassment</option>
                <option>Wage & Hour Violations</option>
                <option>Whistleblower Retaliation</option>
                <option>FMLA / Medical Leave</option>
                <option>Disability / ADA</option>
                <option>Other Employment Issue</option>
              </select>
              <select
                className="border border-gray-200 px-4 py-3 text-sm focus:outline-none text-gray-500"
                defaultValue=""
              >
                <option value="" disabled>
                  State where it happened
                </option>
                {[
                  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut",
                  "Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa",
                  "Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan",
                  "Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire",
                  "New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio",
                  "Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota",
                  "Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia",
                  "Wisconsin","Wyoming","Washington D.C.",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button
                type="submit"
                className="btn-primary text-center w-full"
                style={{ border: "none", cursor: "pointer", fontSize: "0.875rem" }}
              >
                Get My Free Case Review
              </button>
            </form>
            <p style={{ color: "var(--muted)" }} className="text-xs text-center mt-3">
              100% confidential. No spam. No commitment.
            </p>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <section style={{ backgroundColor: "var(--navy)" }} className="py-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div
                  style={{ color: "var(--orange)" }}
                  className="text-3xl md:text-4xl font-black"
                >
                  {s.value}
                </div>
                <div className="text-white/60 text-xs uppercase tracking-widest mt-1">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRACTICE AREAS */}
      <section style={{ backgroundColor: "white" }} className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="section-label mb-3">What We Handle</p>
            <h2
              style={{ color: "var(--navy)" }}
              className="text-4xl md:text-5xl font-black uppercase"
            >
              Practice Areas
            </h2>
            <p style={{ color: "var(--muted)" }} className="text-lg mt-4 max-w-xl mx-auto">
              If your employer violated your rights, there's a law against it. We enforce it.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {practiceAreas.map((area) => (
              <Link
                key={area.title}
                href="/practice-areas"
                className="group block p-8 border border-gray-100 hover:border-orange-200 hover:shadow-lg transition-all"
              >
                <div className="text-3xl mb-4">{area.icon}</div>
                <h3
                  style={{ color: "var(--navy)" }}
                  className="font-black text-lg uppercase mb-2 group-hover:text-orange-600 transition-colors"
                >
                  {area.title}
                </h3>
                <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                  {area.desc}
                </p>
              </Link>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link href="/practice-areas" className="btn-primary">
              View All Practice Areas
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ backgroundColor: "var(--cream)" }} className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="section-label mb-3">The Process</p>
            <h2
              style={{ color: "var(--navy)" }}
              className="text-4xl md:text-5xl font-black uppercase"
            >
              How We Win
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {steps.map((step) => (
              <div key={step.num} className="relative">
                <div
                  style={{ color: "var(--orange)", lineHeight: 1 }}
                  className="text-7xl font-black opacity-20 mb-4"
                >
                  {step.num}
                </div>
                <h3
                  style={{ color: "var(--navy)" }}
                  className="text-xl font-black uppercase mb-3"
                >
                  {step.title}
                </h3>
                <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <Link href="/free-consultation" className="btn-primary">
              Start My Free Case Review
            </Link>
          </div>
        </div>
      </section>

      {/* NATIONAL COVERAGE SECTION */}
      <section style={{ backgroundColor: "var(--navy)" }} className="py-24">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="section-label mb-4">Nationwide Reach</p>
            <h2 className="text-4xl md:text-5xl font-black uppercase text-white mb-6">
              We Take Cases in{" "}
              <span style={{ color: "var(--orange)" }}>Every State.</span>
            </h2>
            <p className="text-white/70 text-lg leading-relaxed mb-8">
              Employment law varies by state — and we know that. Our national network pairs 
              you with a licensed attorney in your state who knows your local courts, 
              your state laws, and how to win where you live.
            </p>
            <ul className="space-y-3 mb-10">
              {[
                "Licensed attorneys in all 50 states + D.C.",
                "State-specific expertise on discrimination, wage, and leave laws",
                "Local counsel who knows local courts and juries",
                "National oversight ensuring the highest standards",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-white/80 text-sm">
                  <span style={{ color: "var(--orange)" }} className="text-base mt-0.5 shrink-0">✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/free-consultation" className="btn-primary">
              Find My State Attorney
            </Link>
          </div>

          {/* Visual state grid */}
          <div className="text-center">
            <div
              style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
              className="p-10 rounded-sm"
            >
              <div style={{ color: "var(--orange)" }} className="text-6xl font-black mb-2">
                50
              </div>
              <div className="text-white text-2xl font-black uppercase mb-6">States Covered</div>
              <div className="grid grid-cols-5 gap-2">
                {["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
                  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
                  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
                  "VA","WA","WV","WI","WY"].map((state) => (
                  <div
                    key={state}
                    style={{ backgroundColor: "rgba(232,90,27,0.15)", color: "var(--orange)" }}
                    className="text-xs font-bold py-1.5 text-center"
                  >
                    {state}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section style={{ backgroundColor: "white" }} className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <p className="section-label mb-3">Worker Victories</p>
            <h2
              style={{ color: "var(--navy)" }}
              className="text-4xl md:text-5xl font-black uppercase"
            >
              Real Results
            </h2>
            <p style={{ color: "var(--muted)" }} className="text-lg mt-4 max-w-xl mx-auto">
              These aren't just cases. They're people whose lives we changed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t) => (
              <div
                key={t.name}
                style={{ borderTop: "4px solid var(--orange)", backgroundColor: "var(--cream)" }}
                className="p-8"
              >
                <p style={{ color: "var(--text)" }} className="text-base leading-relaxed italic mb-6">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div>
                  <p style={{ color: "var(--navy)" }} className="font-black text-sm uppercase">
                    {t.name} — {t.state}
                  </p>
                  <p style={{ color: "var(--orange)" }} className="text-sm font-bold mt-1">
                    {t.result}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link href="/results" className="btn-primary">
              See More Case Results
            </Link>
          </div>
        </div>
      </section>

      {/* ATTORNEY NETWORK BANNER */}
      <section style={{ backgroundColor: "#1a1033" }} className="py-16 border-t-4" >
        <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="text-center lg:text-left">
            <p className="section-label mb-3" style={{ color: "#a78bfa" }}>
              For Legal Professionals
            </p>
            <h2 className="text-3xl md:text-4xl font-black uppercase text-white mb-3">
              Are You An Attorney?{" "}
              <span style={{ color: "#a78bfa" }}>Join Our Network.</span>
            </h2>
            <p className="text-white/70 text-base max-w-xl">
              Freelance attorneys and firms: pick up employment law cases through LexBridge,
              our attorney marketplace. Apply to projects, set your terms, get paid.
            </p>
          </div>
          <Link
            href="/attorneys"
            style={{
              display: "inline-block",
              backgroundColor: "#a78bfa",
              color: "#1a1033",
              padding: "16px 40px",
              fontWeight: 800,
              fontSize: "0.875rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            Join The Network →
          </Link>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section style={{ backgroundColor: "var(--orange)" }} className="py-20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl md:text-5xl font-black uppercase text-white mb-4">
            Your employer has lawyers.
            <br />
            Now you do too.
          </h2>
          <p className="text-white/90 text-lg mb-10">
            Free consultation. No fees unless we win. Available nationwide.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/free-consultation"
              style={{
                display: "inline-block",
                backgroundColor: "var(--navy)",
                color: "white",
                padding: "16px 40px",
                fontWeight: 700,
                fontSize: "0.875rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                textDecoration: "none",
              }}
            >
              Get Free Case Review
            </Link>
            <a
              href="tel:18005550199"
              style={{
                display: "inline-block",
                border: "2px solid white",
                color: "white",
                padding: "16px 40px",
                fontWeight: 700,
                fontSize: "0.875rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                textDecoration: "none",
              }}
            >
              Call 1-800-555-0199
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
