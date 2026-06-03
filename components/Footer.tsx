import Link from "next/link";

export default function Footer() {
  return (
    <footer style={{ backgroundColor: "var(--navy-dark)" }} className="text-white">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div style={{ backgroundColor: "var(--orange)" }} className="inline-block px-3 py-1.5 mb-4">
              <span className="text-white font-black text-xl tracking-tight uppercase">WorkShield</span>
            </div>
            <p className="text-white/60 text-sm leading-relaxed max-w-sm">
              A national network of employment attorneys fighting for workers in all 50 states. 
              No fees unless we win. Your consultation is always free.
            </p>
            <div className="mt-6">
              <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Call us 24/7</p>
              <a href="tel:18005550199" className="text-2xl font-black text-white hover:text-orange-400 transition-colors">
                1-800-555-0199
              </a>
            </div>
          </div>

          {/* Practice areas */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Practice Areas</h4>
            <ul className="space-y-2">
              {[
                "Wrongful Termination",
                "Workplace Discrimination",
                "Sexual Harassment",
                "Wage & Hour Violations",
                "Whistleblower Protection",
                "FMLA / Medical Leave",
                "Retaliation",
                "ADA / Disability Rights",
              ].map((item) => (
                <li key={item}>
                  <Link
                    href="/practice-areas"
                    className="text-white/60 hover:text-white text-sm transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Quick Links</h4>
            <ul className="space-y-2">
              {[
                { href: "/how-it-works", label: "How We Win" },
                { href: "/results", label: "Case Results" },
                { href: "/about", label: "About Us" },
                { href: "/free-consultation", label: "Free Consultation" },
              ].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-white/60 hover:text-white text-sm transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-3">States We Serve</h4>
              <p className="text-white/60 text-sm">All 50 States + D.C.</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-white/40 text-xs">
            © {new Date().getFullYear()} WorkShield Employment Law. All rights reserved.
          </p>
          <p className="text-white/40 text-xs text-center md:text-right max-w-lg">
            <strong className="text-white/60">Attorney Advertising.</strong> Prior results do not guarantee a similar outcome. 
            WorkShield associates with licensed attorneys in each jurisdiction.
          </p>
        </div>
      </div>
    </footer>
  );
}
