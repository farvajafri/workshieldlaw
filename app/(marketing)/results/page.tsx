import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Case Results | WorkShield Employment Law",
  description:
    "WorkShield has recovered millions for workers nationwide. See our case results in wrongful termination, discrimination, harassment, wage theft, and more.",
};

const results = [
  {
    amount: "$2,400,000",
    type: "Sexual Harassment",
    state: "New York",
    desc: "Executive-level quid pro quo harassment resulting in wrongful termination. Confidential settlement after litigation.",
  },
  {
    amount: "$1,100,000",
    type: "Race Discrimination",
    state: "Texas",
    desc: "Systemic racial discrimination in promotion decisions affecting 14 employees. Class action settlement.",
  },
  {
    amount: "$875,000",
    type: "Wrongful Termination",
    state: "California",
    desc: "Senior software engineer fired after reporting financial fraud to company executives. CFAA retaliation claim.",
  },
  {
    amount: "$620,000",
    type: "Age Discrimination",
    state: "Illinois",
    desc: "55-year-old department head laid off and replaced by a 28-year-old with fewer qualifications. ADEA violation.",
  },
  {
    amount: "$510,000",
    type: "Wage & Hour",
    state: "Florida",
    desc: "Class action for misclassified workers denied overtime over 3 years. 47 employees recovered back wages plus damages.",
  },
  {
    amount: "$480,000",
    type: "Disability Discrimination",
    state: "New Jersey",
    desc: "Employee denied reasonable accommodation for MS diagnosis and subsequently terminated. ADA and NJ LAD violations.",
  },
  {
    amount: "$395,000",
    type: "FMLA Retaliation",
    state: "Georgia",
    desc: "Employee fired two weeks after returning from cancer treatment leave. Clear FMLA retaliation with documented timing.",
  },
  {
    amount: "$340,000",
    type: "Whistleblower",
    state: "Pennsylvania",
    desc: "Pharmaceutical sales rep retaliated against for reporting improper off-label drug marketing to the FDA.",
  },
  {
    amount: "$280,000",
    type: "Wrongful Termination",
    state: "Texas",
    desc: "Fired after reporting workplace safety violations to OSHA. Settlement included front pay and attorney's fees.",
  },
  {
    amount: "$245,000",
    type: "Sexual Harassment",
    state: "Ohio",
    desc: "Hostile work environment created by store manager over 18 months. Employer ignored multiple HR complaints.",
  },
  {
    amount: "$210,000",
    type: "Pregnancy Discrimination",
    state: "Colorado",
    desc: "Demoted immediately after announcing pregnancy, then terminated after returning from maternity leave.",
  },
  {
    amount: "$175,000",
    type: "Race Discrimination",
    state: "Michigan",
    desc: "Black employee passed over for promotion 4 times over 6 years despite superior performance reviews.",
  },
  {
    amount: "$155,000",
    type: "Retaliation",
    state: "Washington",
    desc: "HR complaint about supervisor's discriminatory conduct led to manufactured performance issues and termination.",
  },
  {
    amount: "$140,000",
    type: "Gender Discrimination",
    state: "Massachusetts",
    desc: "Female sales director paid 22% less than male counterpart for equal work. EPA and Title VII claims.",
  },
  {
    amount: "$94,000",
    type: "Wage Theft",
    state: "Arizona",
    desc: "Restaurant workers paid below minimum wage with illegal tip pooling arrangements spanning 2 years.",
  },
  {
    amount: "$88,000",
    type: "ADA Violation",
    state: "Nevada",
    desc: "Retail manager fired after requesting a temporary schedule modification for post-surgery recovery.",
  },
];

export default function Results() {
  return (
    <>
      {/* HERO */}
      <section
        style={{ backgroundColor: "var(--navy)", paddingTop: "4rem" }}
        className="py-24"
      >
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="section-label mb-4">Worker Victories</p>
          <h1 className="text-5xl md:text-6xl font-black uppercase text-white mb-6">
            Our Results
          </h1>
          <p className="text-white/70 text-xl max-w-2xl mx-auto">
            Hundreds of millions recovered for workers across the country. 
            Real cases. Real people. Real outcomes.
          </p>
        </div>
      </section>

      {/* DISCLAIMER */}
      <div style={{ backgroundColor: "var(--cream)", borderBottom: "1px solid #E5E7EB" }} className="py-4">
        <div className="max-w-7xl mx-auto px-6">
          <p style={{ color: "var(--muted)" }} className="text-xs text-center">
            <strong>Attorney Advertising.</strong> Case results shown are for illustrative purposes. 
            Prior results do not guarantee a similar outcome. All settlements are confidential. 
            Client names are withheld. WorkShield associates with licensed attorneys in each jurisdiction.
          </p>
        </div>
      </div>

      {/* RESULTS GRID */}
      <section style={{ backgroundColor: "white" }} className="py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((r, i) => (
              <div
                key={i}
                style={{ borderTop: "4px solid var(--orange)" }}
                className="p-6 bg-gray-50"
              >
                <div
                  style={{ color: "var(--navy)" }}
                  className="text-3xl font-black mb-1"
                >
                  {r.amount}
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <span
                    style={{ backgroundColor: "var(--orange)", color: "white" }}
                    className="text-xs font-bold uppercase px-2 py-0.5"
                  >
                    {r.type}
                  </span>
                  <span style={{ color: "var(--muted)" }} className="text-xs">
                    {r.state}
                  </span>
                </div>
                <p style={{ color: "var(--muted)" }} className="text-sm leading-relaxed">
                  {r.desc}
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
            Your case could be next.
          </h2>
          <p className="text-white/90 mb-8">
            Free consultation. No fees unless we win. We fight for workers in all 50 states.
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
