'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2, X, AlertCircle, CheckCircle2, Receipt, Loader2, Sparkles } from 'lucide-react';
import { formatOdds } from '@iczplay/shared';
import { useBetSlip } from '@/contexts/BetSlipContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError } from '@/services/api';
import { placeBet, validateBetSlip } from '@/services/betting';
import { WalletSummary } from '@/services/auth';

export function BetSlip() {
  const {
    items,
    stakeNaira,
    stakeKobo,
    combinedOddsScaled,
    potentialPayoutKobo,
    isMobileOpen,
    setMobileOpen,
    setStakeNaira,
    removeSelection,
    clearSlip,
  } = useBetSlip();
  const { user, updateWallet } = useAuth();
  const { currency, currencyConfig, formatAmount, isJurisdictionRestricted } = useLocale();
  const { pushToast } = useToast();
  const quickStakes = currencyConfig.quickStakesMajor || [5, 10, 25, 50, 100];
  const minStakeMinor = currencyConfig.minStakeMinor || 100;

  const [acceptOddsChanges, setAcceptOddsChanges] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedRef, setPlacedRef] = useState<string | null>(null);
  const [validationIssues, setValidationIssues] = useState<string[]>([]);

  useEffect(() => {
    if (items.length === 0) {
      setValidationIssues([]);
      setErrorMsg(null);
      return;
    }
    const timer = setTimeout(() => {
      void validateBetSlip(
        items.map((i) => ({
          eventId: i.eventId,
          marketId: i.marketId,
          selectionId: i.selectionId,
          expectedOddsScaled: i.oddsScaled,
        })),
        stakeKobo,
      )
        .then((res) => setValidationIssues(res.issues))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [items, stakeKobo]);

  const handlePlaceBet = async () => {
    setErrorMsg(null);
    setPlacedRef(null);
    if (!user) {
      setErrorMsg('Please log in to place a demo bet.');
      return;
    }
    if (isJurisdictionRestricted) {
      setErrorMsg('Betting is restricted in your selected jurisdiction.');
      return;
    }
    if (items.length === 0) return;
    if (stakeKobo < minStakeMinor) {
      setErrorMsg(`Minimum stake is ${formatAmount(minStakeMinor, user.wallet?.currency || currency)}.`);
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `slip-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const res = await placeBet({
        idempotencyKey,
        stakeKobo,
        betType: items.length === 1 ? 'SINGLE' : 'ACCUMULATOR',
        acceptOddsChanges,
        selections: items.map((i) => ({
          eventId: i.eventId,
          marketId: i.marketId,
          selectionId: i.selectionId,
          expectedOddsScaled: i.oddsScaled,
        })),
      });

      if (res.wallet) {
        updateWallet(res.wallet as WalletSummary);
      }
      setPlacedRef(res.bet.reference);
      clearSlip();
      pushToast('Bet Placed!', `Ticket ${res.bet.reference} accepted.`, 'success');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Failed to place bet. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const slipContent = (
    <div className="flex flex-col rounded-2xl border border-[#2D3F61] bg-[#1E2B43] shadow-brand-card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#2D3F61] bg-[#101C35] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-[#00E676]" />
          <span className="font-extrabold text-sm text-white">Betting Slip</span>
          <span className="rounded-full bg-[#00E676] px-2 py-0.5 text-xs font-extrabold text-[#101C35]">
            {items.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              onClick={clearSlip}
              className="text-xs font-semibold text-slate-300 hover:text-red-400 flex items-center gap-1 transition"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          )}
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white"
            aria-label="Close betting slip"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {placedRef && (
        <div className="m-3.5 rounded-xl border border-[#00E676]/50 bg-[#00E676]/15 p-3.5 text-xs text-white flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-[#00E676] shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-[#00E676]">Demo Bet Accepted!</div>
            <div className="mt-0.5">
              Reference: <span className="font-mono font-bold text-white">{placedRef}</span>
            </div>
            <Link href="/my-bets" className="mt-1.5 inline-block font-semibold text-[#00E676] underline">
              View in My Bets →
            </Link>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-300 space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#101C35] border border-[#2D3F61] text-[#00E676]">
            <Receipt className="h-5 w-5" />
          </div>
          <p className="text-sm font-bold text-white">Your betting slip is empty</p>
          <p className="text-slate-300 leading-relaxed">
            Tap any odds button on a live or upcoming match to build a Single or Accumulator ticket.
          </p>
        </div>
      ) : (
        <div className="p-4 space-y-3.5">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB020]/15 px-3 py-1 text-[11px] font-bold text-[#FFB020] border border-[#FFB020]/35">
            {items.length > 1 && <Sparkles className="h-3.5 w-3.5" />}
            {items.length === 1 ? 'Single Bet' : `Accumulator (${items.length} Legs)`}
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={item.selectionId}
                className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{item.selectionName}</div>
                    <div className="text-[11px] text-slate-300 truncate">{item.marketName}</div>
                    <div className="text-[11px] text-slate-400 truncate">{item.eventName}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-lg bg-[#1E2B43] border border-[#2D3F61] px-2.5 py-1 font-extrabold text-[#00E676] tabular-nums">
                      {formatOdds(item.oddsScaled)}
                    </span>
                    <button
                      onClick={() => removeSelection(item.selectionId)}
                      className="text-slate-400 hover:text-red-400 transition"
                      aria-label="Remove selection"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {validationIssues.length > 0 && (
            <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200 space-y-1">
              {validationIssues.map((iss) => (
                <div key={iss} className="flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                  <span>{iss}</span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-[#2D3F61]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                Stake ({user?.wallet?.currency || currency})
              </span>
              <input
                type="number"
                min={Math.max(1, minStakeMinor / 10 ** currencyConfig.decimals)}
                step="any"
                value={stakeNaira}
                onChange={(e) => setStakeNaira(Math.max(0, Number(e.target.value)))}
                className="w-32 rounded-xl border border-[#2D3F61] bg-[#0B1427] px-3 py-2 text-right text-sm font-extrabold text-white tabular-nums focus:border-[#00E676] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {quickStakes.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setStakeNaira(amt)}
                  className="rounded-lg border border-[#2D3F61] bg-[#101C35] py-1.5 text-[11px] font-bold text-slate-200 hover:border-[#00E676]/60 hover:text-[#00E676] transition"
                >
                  {currencyConfig.symbol}{amt >= 1000 ? `${amt / 1000}k` : amt}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={acceptOddsChanges}
                onChange={(e) => setAcceptOddsChanges(e.target.checked)}
                className="rounded border-[#2D3F61] bg-[#0B1427] accent-[#00E676]"
              />
              Accept automatic live odds changes
            </label>

            <div className="rounded-xl border border-[#2D3F61] bg-[#101C35] p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Combined Odds</span>
                <span className="font-extrabold text-[#FFB020] tabular-nums">
                  {formatOdds(combinedOddsScaled)}
                </span>
              </div>
              <div className="flex justify-between text-sm items-baseline">
                <span className="text-white font-semibold">Potential Return</span>
                <span className="font-black text-base text-[#00E676] tabular-nums">
                  {formatAmount(potentialPayoutKobo, user?.wallet?.currency)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-xs text-red-200">
                {errorMsg}
              </div>
            )}

            {user ? (
              <button
                type="button"
                disabled={
                  submitting ||
                  validationIssues.length > 0 ||
                  stakeKobo < minStakeMinor ||
                  isJurisdictionRestricted
                }
                onClick={handlePlaceBet}
                className="icz-btn-primary w-full py-3 text-sm"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Validating & Placing Bet...' : 'Place Demo Bet'}
              </button>
            ) : (
              <Link
                href="/auth/login"
                className="icz-btn-primary w-full py-3 text-sm text-center"
              >
                Log In to Place Bet
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block sticky top-20">{slipContent}</aside>
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/75 backdrop-blur-sm lg:hidden">
          <div className="w-full max-h-[88vh] overflow-y-auto rounded-t-2xl bg-[#101C35] p-3">
            {slipContent}
          </div>
        </div>
      )}
    </>
  );
}
