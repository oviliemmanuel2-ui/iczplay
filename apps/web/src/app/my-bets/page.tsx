'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Receipt } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { WalletSummary } from '@/services/auth';
import { executeCashOut, fetchCashOutQuote, fetchMyBets, PlacedBet } from '@/services/betting';

const STATUS_TABS = ['ALL', 'PENDING', 'WON', 'LOST', 'VOID', 'CASHED_OUT'];

export default function MyBetsPage() {
  const { user, loading: authLoading, updateWallet } = useAuth();
  const { formatAmount, formatMatchTime, formatOddsDisplay } = useLocale();
  const { pushToast } = useToast();
  const [bets, setBets] = useState<PlacedBet[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [cashOutQuotes, setCashOutQuotes] = useState<
    Record<string, { eligible: boolean; cashOutOfferKobo: number }>
  >({});
  const [cashOutPercentMap, setCashOutPercentMap] = useState<Record<string, number>>({});
  const [cashingOutId, setCashingOutId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBets = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchMyBets(statusFilter === 'ALL' ? undefined : statusFilter);
      setBets(list);
      const pendingBets = list.filter((b) => b.status === 'PENDING');
      const quotesEntries = await Promise.all(
        pendingBets.map(async (b) => {
          try {
            const q = await fetchCashOutQuote(b.id);
            return [b.id, { eligible: q.eligible, cashOutOfferKobo: q.cashOutOfferKobo }] as const;
          } catch {
            return [b.id, { eligible: false, cashOutOfferKobo: 0 }] as const;
          }
        }),
      );
      setCashOutQuotes(Object.fromEntries(quotesEntries));
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter]);

  useEffect(() => {
    void loadBets();
  }, [loadBets]);

  const handleCashOut = async (betId: string) => {
    const pct = cashOutPercentMap[betId] ?? 100;
    setCashingOutId(betId);
    try {
      const res = await executeCashOut(betId, pct);
      if (res.wallet) {
        updateWallet(res.wallet as WalletSummary);
      }
      pushToast(
        pct < 100 ? `Partial Cash-Out (${pct}%)!` : 'Bet Cashed Out!',
        `Returned ${formatAmount(res.cashOutOfferKobo, user?.wallet?.currency)} to your wallet.`,
        'success',
      );
      await loadBets();
    } catch (err) {
      pushToast(
        'Cash-Out Unavailable',
        err instanceof Error ? err.message : 'Unable to execute cash-out.',
        'error',
      );
    } finally {
      setCashingOutId(null);
    }
  };

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-lg icz-card p-8 text-center space-y-4">
        <Receipt className="h-10 w-10 text-[#00E676] mx-auto" />
        <h1 className="text-xl font-bold text-white">Sign in to view My Bets</h1>
        <Link href="/auth/login" className="icz-btn-primary px-6 py-2.5 text-sm">
          Log In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">My Bets &amp; History</h1>
          <p className="text-xs text-slate-300">
            Track active, won, lost, and voided demo betting tickets.
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === tab
                  ? 'bg-[#00E676] text-[#101C35] shadow-brand-glow'
                  : 'bg-[#1E2B43] text-slate-200 border border-[#2D3F61] hover:bg-[#273856]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-[#1E2B43] animate-pulse border border-[#2D3F61]" />
          ))}
        </div>
      ) : bets.length === 0 ? (
        <div className="icz-card p-8 text-center text-sm text-slate-300">
          No bets found for filter &ldquo;{statusFilter}&rdquo;.{' '}
          <Link href="/" className="text-[#00E676] font-bold underline">
            Browse matches →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bets.map((bet) => (
            <div key={bet.id} className="icz-card p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2D3F61] pb-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-white">{bet.reference}</span>
                  <span className="rounded-lg bg-[#101C35] border border-[#2D3F61] px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                    {bet.betType}
                  </span>
                  <span className="text-slate-400">
                    {formatMatchTime(bet.createdAt)}
                  </span>
                </div>
                <span
                  className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                    bet.status === 'WON'
                      ? 'bg-[#00E676] text-[#101C35]'
                      : bet.status === 'LOST'
                        ? 'bg-[#FF4D6D]/20 text-[#FF6B86] border border-[#FF4D6D]/40'
                        : bet.status === 'VOID'
                          ? 'bg-[#FFB020]/20 text-[#FFB020] border border-[#FFB020]/40'
                          : 'bg-[#101C35] text-white border border-[#2D3F61]'
                  }`}
                >
                  {bet.status}
                </span>
              </div>

              <div className="space-y-2">
                {bet.selections.map((sel) => (
                  <div
                    key={sel.id}
                    className="flex items-center justify-between text-xs rounded-xl bg-[#101C35] border border-[#2D3F61] px-3.5 py-2.5"
                  >
                    <div>
                      <div className="font-bold text-white">{sel.selectionName}</div>
                      <div className="text-slate-300">
                        {sel.marketName} · {sel.eventName}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold text-[#FFB020] tabular-nums">
                        @{formatOddsDisplay(sel.oddsScaled)}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-300">{sel.status}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs">
                <div>
                  <span className="text-slate-300">Stake: </span>
                  <span className="font-bold text-white tabular-nums">
                    {formatAmount(bet.stakeKobo, user?.wallet?.currency)}
                  </span>
                  <span className="text-slate-500 mx-2">·</span>
                  <span className="text-slate-300">Total Odds: </span>
                  <span className="font-extrabold text-[#FFB020] tabular-nums">
                    {formatOddsDisplay(bet.combinedOddsScaled)}
                  </span>
                  {bet.partialCashOutKobo ? (
                    <>
                      <span className="text-slate-500 mx-2">·</span>
                      <span className="text-[#00E676] font-semibold">
                        Partial Cashed: {formatAmount(bet.partialCashOutKobo, user?.wallet?.currency)}
                      </span>
                    </>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {bet.status === 'PENDING' && cashOutQuotes[bet.id]?.eligible && (() => {
                    const pct = cashOutPercentMap[bet.id] ?? 100;
                    const offerForPct = Math.floor((cashOutQuotes[bet.id].cashOutOfferKobo * pct) / 100);
                    return (
                      <div className="flex items-center gap-1.5">
                        <select
                          value={pct}
                          onChange={(e) =>
                            setCashOutPercentMap((prev) => ({ ...prev, [bet.id]: Number(e.target.value) }))
                          }
                          aria-label="Cash out percentage"
                          className="rounded-lg border border-[#2D3F61] bg-[#101C35] px-2 py-1.5 text-[11px] font-bold text-white"
                        >
                          <option value={25}>25% Partial</option>
                          <option value={50}>50% Partial</option>
                          <option value={75}>75% Partial</option>
                          <option value={100}>100% Full</option>
                        </select>
                        <button
                          type="button"
                          disabled={cashingOutId === bet.id}
                          onClick={() => void handleCashOut(bet.id)}
                          className="rounded-xl bg-[#FFB020] px-3.5 py-1.5 text-xs font-extrabold text-[#101C35] hover:brightness-105 disabled:opacity-60 transition"
                        >
                          {cashingOutId === bet.id
                            ? 'Cashing Out...'
                            : `Cash Out ${formatAmount(offerForPct, user?.wallet?.currency)}`}
                        </button>
                      </div>
                    );
                  })()}
                  <div>
                    {bet.status === 'WON' || bet.status === 'VOID' || bet.status === 'CASHED_OUT' ? (
                      <>
                        <span className="text-slate-300">
                          {bet.status === 'CASHED_OUT' ? 'Cashed Out: ' : 'Settled Return: '}
                        </span>
                        <span className="font-black text-sm text-[#00E676] tabular-nums">
                          {formatAmount(bet.payoutKobo, user?.wallet?.currency)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-300">Potential Return: </span>
                        <span className="font-bold text-white tabular-nums">
                          {formatAmount(bet.potentialPayoutKobo, user?.wallet?.currency)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
