import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "WorkShield — Employment Lawyers Fighting for Workers Nationwide",
  description:
    "WorkShield is a national employment law firm representing workers in all 50 states. Wrongful termination, discrimination, harassment, wage theft, FMLA, and more. Free consultation.",
  keywords:
    "employment lawyer, wrongful termination attorney, workplace discrimination, sexual harassment attorney, wage theft lawyer, FMLA lawyer, employment law nationwide",
  openGraph: {
    title: "WorkShield — Employment Lawyers Fighting for Workers Nationwide",
    description:
      "Fighting for workers in all 50 states. Free consultation. No fees unless we win.",
    type: "website",
    url: "https://workshieldlaw.com",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
