import type { Metadata } from 'next';
import { Inter, Instrument_Serif } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-serif' });

export const metadata: Metadata = {
  title: {
    default: 'LexBridge: the marketplace where lawyers hire lawyers',
    template: '%s · LexBridge',
  },
  description:
    'Hire a licensed attorney to cover a hearing, take on a project, bill hourly, or join your team on a monthly subscription. Or find that work yourself.',
  openGraph: {
    title: 'LexBridge: the marketplace where lawyers hire lawyers',
    description:
      'Hearing coverage, flat-fee projects, hourly work and monthly subscriptions, all from licensed attorneys.',
    type: 'website',
    siteName: 'LexBridge',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
