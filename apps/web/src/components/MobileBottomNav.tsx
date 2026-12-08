'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Radio, Trophy, Receipt, Wallet } from 'lucide-react';
import { useBetSlip } from '@/contexts/BetSlipContext';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { items, setMobileOpen } = useBetSlip();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#2D3F61] bg-[#101C35]/95 backdrop-blur-md lg:hidden shadow-2xl">
      <div className="grid grid-cols-5 h-16">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            pathname === '/' ? 'text-[#00E676]' : 'text-slate-300'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </Link>
        <Link
          href="/live"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            pathname === '/live' ? 'text-[#00E676]' : 'text-slate-300'
          }`}
        >
          <Radio className="h-5 w-5" />
          <span>Live</span>
        </Link>
        <Link
          href="/sports"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            pathname === '/sports' ? 'text-[#00E676]' : 'text-slate-300'
          }`}
        >
          <Trophy className="h-5 w-5" />
          <span>Sports</span>
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-bold text-[#FFB020]"
        >
          <Receipt className="h-5 w-5" />
          <span>Slip</span>
          {items.length > 0 && (
            <span className="absolute top-1.5 right-4 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#00E676] px-1 text-[10px] font-extrabold text-[#101C35]">
              {items.length}
            </span>
          )}
        </button>
        <Link
          href="/wallet"
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
            pathname === '/wallet' ? 'text-[#00E676]' : 'text-slate-300'
          }`}
        >
          <Wallet className="h-5 w-5" />
          <span>Wallet</span>
        </Link>
      </div>
    </div>
  );
}
