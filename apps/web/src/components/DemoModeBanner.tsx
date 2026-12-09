'use client';

import React from 'react';
import { ShieldAlert, Globe2 } from 'lucide-react';
import { useLocale } from '@/contexts/LocaleContext';

export function DemoModeBanner() {
  const { countryInfo, currency, isJurisdictionRestricted } = useLocale();

  return (
    <div>
      <div className="bg-[#0B1427] border-b border-[#2D3F61] px-4 py-1.5 text-center text-xs text-slate-200 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB020]/15 border border-[#FFB020]/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFB020] shrink-0">
          <ShieldAlert className="h-3 w-3" /> Demo Mode
        </span>
        <span className="text-slate-200">
          Virtual {currency} balances &amp; simulated transactions active pending applicable gaming licenses &amp; payment approvals. Real-money wagering is disabled.
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#2D3F61] bg-[#1E2B43] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
          <Globe2 className="h-3 w-3 text-[#00E676]" /> {countryInfo.name} ({currency})
        </span>
      </div>

      {isJurisdictionRestricted && (
        <div className="bg-red-950/80 border-b border-red-500/40 px-4 py-1.5 text-center text-xs font-semibold text-red-200">
          Jurisdiction Notice: Online betting is restricted in {countryInfo.name} ({countryInfo.isoCode}).{' '}
          {countryInfo.regulatoryNote || 'Registration and bet placement are disabled for this jurisdiction.'}
        </div>
      )}
    </div>
  );
}
