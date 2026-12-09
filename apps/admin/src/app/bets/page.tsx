'use client';

import React, { useEffect, useState } from 'react';
import { formatMoney, formatOdds } from '@iczplay/shared';
import { adminFetch, AdminApiError } from '@/services/adminApi';

interface AdminBet {
  id: string;
  reference: string;
  betType: string;
  status: string;
  stakeKobo: number;
  combinedOddsScaled: number;
  potentialPayoutKobo: number;
  payoutKobo: number;
  user: { email: string; fullName: string };
  settlement: { outcome: string } | null;
}

export default function AdminBetsPage() {
  const [bets, setBets] = useState<AdminBet[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const data = await adminFetch<AdminBet[]>('/admin/bets');
    setBets(data);
  };

  useEffect(() => {
    void load().catch(() => {});
  }, []);

  const override = async (betId: string, newOutcome: 'WON' | 'LOST' | 'VOID') => {
    const reason = prompt(`Audit reason for overriding settlement to ${newOutcome}:`);
    if (!reason) return;
    try {
      await adminFetch(`/admin/settlements/${betId}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ newOutcome, reason }),
      });
      setMsg(`Bet adjusted to ${newOutcome} with compensating ledger entry.`);
      await load();
    } catch (e) {
      setMsg(e instanceof AdminApiError ? e.message : 'Override failed');
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-white">Betting &amp; Settlement Management</h1>
      {msg && (
        <div className="rounded-xl border border-[#00E676]/40 bg-[#1E2B43] px-3.5 py-2 text-xs font-semibold text-[#00E676]">
          {msg}
        </div>
      )}
      <div className="icz-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#101C35] text-slate-300 border-b border-[#2D3F61]">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Stake</th>
              <th className="px-4 py-3">Odds</th>
              <th className="px-4 py-3">Payout</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Override</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2D3F61]">
            {bets.map((b) => (
              <tr key={b.id} className="hover:bg-[#273856]/40">
                <td className="px-4 py-3 font-mono font-bold text-white">{b.reference}</td>
                <td className="px-4 py-3 text-slate-200">{b.user.email}</td>
                <td className="px-4 py-3 text-slate-200">{b.betType}</td>
                <td className="px-4 py-3 tabular-nums font-bold text-white">{formatMoney(b.stakeKobo, 'USD')}</td>
                <td className="px-4 py-3 tabular-nums font-bold text-[#FFB020]">{formatOdds(b.combinedOddsScaled)}</td>
                <td className="px-4 py-3 tabular-nums font-bold text-[#00E676]">{formatMoney(b.payoutKobo, 'USD')}</td>
                <td className="px-4 py-3 font-extrabold">{b.status}</td>
                <td className="px-4 py-3 text-right space-x-1">
                  {b.settlement && (
                    <>
                      <button
                        onClick={() => void override(b.id, 'WON')}
                        className="rounded-lg bg-[#00E676]/20 px-2.5 py-1 font-bold text-[#00E676]"
                      >
                        WON
                      </button>
                      <button
                        onClick={() => void override(b.id, 'VOID')}
                        className="rounded-lg bg-[#FFB020]/20 px-2.5 py-1 font-bold text-[#FFB020]"
                      >
                        VOID
                      </button>
                      <button
                        onClick={() => void override(b.id, 'LOST')}
                        className="rounded-lg bg-red-500/20 px-2.5 py-1 font-bold text-red-300"
                      >
                        LOST
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
