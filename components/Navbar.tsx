"use client";
import { useState } from "react";
import Link from "next/link";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/practice-areas", label: "Practice Areas" },
    { href: "/how-it-works", label: "How We Win" },
    { href: "/results", label: "Our Results" },
    { href: "/about", label: "About Us" },
    { href: "/attorneys", label: "Attorney Network" },
  ];

  return (
    <nav
      style={{ backgroundColor: "var(--navy)" }}
      className="fixed top-0 left-0 right-0 z-50 shadow-lg"
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div
            style={{ backgroundColor: "var(--orange)" }}
            className="px-3 py-1.5"
          >
            <span className="text-white font-black text-xl tracking-tight uppercase">
              WorkShield
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-white/80 hover:text-white text-sm font-semibold tracking-wide uppercase transition-colors"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/free-consultation"
            className="btn-primary text-sm"
            style={{ padding: "10px 24px" }}
          >
            Free Consultation
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-white"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {open ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div
          style={{ backgroundColor: "var(--navy-dark)" }}
          className="md:hidden px-6 pb-4 flex flex-col gap-4"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="text-white/80 hover:text-white text-sm font-semibold tracking-wide uppercase"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/free-consultation"
            onClick={() => setOpen(false)}
            className="btn-primary text-center text-sm"
            style={{ padding: "12px 24px" }}
          >
            Free Consultation
          </Link>
        </div>
      )}
    </nav>
  );
}
