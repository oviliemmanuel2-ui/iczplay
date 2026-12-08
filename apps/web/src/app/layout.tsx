import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'ICZPLAY — Independent Sportsbook Platform',
  description:
    'Built for the Game. Designed for the Future. Independent sportsbook featuring live betting, accumulator slips, double-entry virtual wallet, and instant demo settlement.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
