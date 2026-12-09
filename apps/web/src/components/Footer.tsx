import React from 'react';
import Link from 'next/link';
import { ADMIN_URL } from '@/services/api';
import { IczPlayLogo } from './IczPlayLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#2D3F61] bg-[#0B1427] pb-20 lg:pb-10">
      <div className="mx-auto max-w-[1440px] px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs text-slate-300">
        <div className="space-y-3.5">
          <IczPlayLogo size="sm" />
          <p className="leading-relaxed text-slate-300">
            ICZPLAY — Independent International Sportsbook Platform. Built for the Game. Designed for the Future.
          </p>
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#FFB020]/40 bg-[#FFB020]/10 px-3 py-1.5 text-[#FFB020] font-bold">
            18+ / Legal Age ONLY · Play Responsibly
          </div>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-white font-bold uppercase tracking-wider">Sportsbook</h4>
          <ul className="space-y-2">
            <li><Link href="/live" className="hover:text-[#00E676] transition">Live Match Centre</Link></li>
            <li><Link href="/football" className="hover:text-[#00E676] transition">Football</Link></li>
            <li><Link href="/basketball" className="hover:text-[#00E676] transition">Basketball</Link></li>
            <li><Link href="/matches" className="hover:text-[#00E676] transition">Fixtures &amp; Calendar</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-white font-bold uppercase tracking-wider">Account &amp; Help</h4>
          <ul className="space-y-2">
            <li><Link href="/wallet" className="hover:text-[#00E676] transition">Multi-Currency Wallet</Link></li>
            <li><Link href="/my-bets" className="hover:text-[#00E676] transition">My Bets</Link></li>
            <li><Link href="/account" className="hover:text-[#00E676] transition">Responsible Gambling &amp; KYC</Link></li>
            <li><Link href="/support" className="hover:text-[#00E676] transition">Customer Support &amp; FAQ</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h4 className="text-white font-bold uppercase tracking-wider">Compliance &amp; Operations</h4>
          <p className="leading-relaxed text-slate-300">
            Operated in Demo Mode using virtual multi-currency balances. Real-money betting remains disabled in each jurisdiction until all applicable gaming licenses and payment approvals are obtained.
          </p>
          <a
            href={ADMIN_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#00E676] hover:underline pt-1"
          >
            ICZPLAY Admin Console →
          </a>
        </div>
      </div>
    </footer>
  );
}
