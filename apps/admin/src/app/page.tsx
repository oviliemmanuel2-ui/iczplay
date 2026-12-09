'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatMoney } from '@iczplay/shared';
import { adminFetch } from '@/services/adminApi';

interface OverviewData {
  registeredCustomers: number;
  activeCustomers: number;
  totalBetsCount: number;
  totalStakesKobo: number;
  totalPayoutsKobo: number;
  totalDepositsCount: number;
  totalDepositsKobo: number;
  totalWithdrawalsCount: number;
  totalWithdrawalsKobo: number;
  grossGamingRevenueKobo: number;
  netGamingRevenueKobo: number;
  pendingSettlements: number;
  openRiskAlerts: number;
  pendingWithdrawals: number;
  pendingKyc: number;
  ledgerBalanced: boolean;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void adminFetch<OverviewData>('/admin/overview')
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load overview'));
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200">
        {error}
      </div>
    );
  }

  if (!data) {
    return <div className="text-sm text-slate-300">Loading real-time ICZPLAY metrics...</div>;
  }

  const cards = [
    { label: 'Registered Customers', value: String(data.registeredCustomers) },
    { label: 'Active Customers', value: String(data.activeCustomers) },
    { label: 'Total Betting Stakes', value: formatMoney(data.totalStakesKobo, 'USD') },
    { label: 'Total Payouts', value: formatMoney(data.totalPayoutsKobo, 'USD') },
    { label: 'Demo Deposits', value: formatMoney(data.totalDepositsKobo, 'USD') },
    { label: 'Demo Withdrawals', value: formatMoney(data.totalWithdrawalsKobo, 'USD') },
    { label: 'Gross Gaming Revenue (GGR)', value: formatMoney(data.grossGamingRevenueKobo, 'USD'), highlight: true },
    { label: 'Net Gaming Revenue (NGR)', value: formatMoney(data.netGamingRevenueKobo, 'USD'), highlight: true },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">Business Overview</h1>
          <p className="text-xs text-slate-300">Live database &amp; double-entry ledger metrics</p>
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
            data.ledgerBalanced
              ? 'border-[#00E676]/45 bg-[#00E676]/15 text-[#00E676]'
              : 'border-red-400/45 bg-red-500/15 text-red-300'
          }`}
        >
          {data.ledgerBalanced ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
          Double-Entry Ledger: {data.ledgerBalanced ? 'BALANCED' : 'MISMATCH'}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="icz-card p-4 sm:p-5">
            <div className="text-xs font-semibold text-slate-300">{c.label}</div>
            <div
              className={`mt-1.5 text-xl font-black tabular-nums ${
                c.highlight ? 'text-[#00E676]' : 'text-white'
              }`}
            >
              {c.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/bets" className="icz-card p-4 sm:p-5 hover:border-[#FFB020]/60 transition">
          <div className="text-xs font-semibold text-slate-300">Pending Settlements</div>
          <div className="mt-1.5 text-2xl font-black text-[#FFB020] tabular-nums">
            {data.pendingSettlements}
          </div>
        </Link>
        <Link href="/finance" className="icz-card p-4 sm:p-5 hover:border-[#FFB020]/60 transition">
          <div className="text-xs font-semibold text-slate-300">Pending Withdrawals</div>
          <div className="mt-1.5 text-2xl font-black text-[#FFB020] tabular-nums">
            {data.pendingWithdrawals}
          </div>
        </Link>
        <Link href="/kyc" className="icz-card p-4 sm:p-5 hover:border-[#00E676]/60 transition">
          <div className="text-xs font-semibold text-slate-300">Pending KYC Reviews</div>
          <div className="mt-1.5 text-2xl font-black text-[#00E676] tabular-nums">
            {data.pendingKyc}
          </div>
        </Link>
        <Link href="/risk" className="icz-card p-4 sm:p-5 hover:border-red-400/60 transition">
          <div className="text-xs font-semibold text-slate-300">Open Risk Alerts</div>
          <div className="mt-1.5 text-2xl font-black text-red-400 tabular-nums">
            {data.openRiskAlerts}
          </div>
        </Link>
      </div>
    </div>
  );
}
