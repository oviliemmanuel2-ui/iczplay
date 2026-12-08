'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';

export function DemoModeBanner() {
  return (
    <div className="bg-[#0B1427] border-b border-[#2D3F61] px-4 py-1.5 text-center text-xs text-slate-200 flex items-center justify-center gap-2">
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFB020] shrink-0">
        <ShieldAlert className="h-3 w-3" /> Demo Mode
      </span>
      <span className="text-slate-200">
        Virtual ₦ balances &amp; simulated transactions active pending Nigerian gaming licenses &amp; payment approvals. Real-money betting is disabled.
      </span>
    </div>
  );
}
