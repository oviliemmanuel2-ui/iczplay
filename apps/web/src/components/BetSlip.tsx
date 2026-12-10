'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Trash2, X, AlertCircle, CheckCircle2, Receipt, Loader2, Sparkles, Layers } from 'lucide-react';
import {
  calculateImpliedProbabilityPct,
  calculatePotentialPayoutKobo,
  calculatePotentialProfitMinor,
  calculateSystemBetSummary,
  SystemBetRule,
} from '@iczplay/shared';
import { useBetSlip } from '@/contexts/BetSlipContext';
import { useAuth } from '@/contexts/AuthContext';
import { useLocale } from '@/contexts/LocaleContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError } from '@/services/api';
import { placeBet, validateBetSlip } from '@/services/betting';
import { WalletSummary } from '@/services/auth';

const SYSTEM_RULES: Array<{ code: SystemBetRule; label: string }> = [
  { code: 'DOUBLES', label: 'Doubles (2-folds, 3+ legs)' },
  { code: 'TREBLES', label: 'Trebles (3-folds, 4+ legs)' },
  { code: 'TRIXIE', label: 'Trixie (4 bets, 3 legs)' },
  { code: 'PATENT', label: 'Patent (7 bets, 3 legs)' },
  { code: 'YANKEE', label: 'Yankee (11 bets, 4 legs)' },
  { code: 'LUCKY_15', label: 'Lucky 15 (15 bets, 4 legs)' },
  { code: 'CANADIAN', label: 'Canadian / Super Yankee (26 bets, 5 legs)' },
  { code: 'LUCKY_31', label: 'Lucky 31 (31 bets, 5 legs)' },
  { code: 'HEINZ', label: 'Heinz (57 bets, 6 legs)' },
  { code: 'LUCKY_63', label: 'Lucky 63 (63 bets, 6 legs)' },
  { code: 'SUPER_HEINZ', label: 'Super Heinz (120 bets, 7 legs)' },
  { code: 'GOLIATH', label: 'Goliath (247 bets, 8 legs)' },
  { code: 'ROUND_ROBIN', label: 'Round Robin (2-folds + Acca, 3+ legs)' },
];

export function BetSlip() {
  const {
    items,
    stakeNaira,
    stakeKobo,
    combinedOddsScaled,
    potentialPayoutKobo,
    isBetBuilder,
    isMobileOpen,
    setMobileOpen,
    setStakeNaira,
    removeSelection,
    updateSelectionOdds,
    clearSlip,
  } = useBetSlip();
  const { user, updateWallet } = useAuth();
  const { currency, currencyConfig, formatAmount, formatOddsDisplay, isJurisdictionRestricted } = useLocale();
  const { pushToast } = useToast();
  const quickStakes = currencyConfig.quickStakesMajor || [5, 10, 25, 50, 100];
  const minStakeMinor = currencyConfig.minStakeMinor || 100;

  const [betMode, setBetMode] = useState<'ACCUMULATOR' | 'SINGLES' | 'SYSTEM'>('ACCUMULATOR');
  const [systemRule, setSystemRule] = useState<SystemBetRule>('DOUBLES');
  const [acceptOddsChanges, setAcceptOddsChanges] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedRef, setPlacedRef] = useState<string | null>(null);
  const [validationIssues, setValidationIssues] = useState<string[]>([]);
  const [pendingOddsChanges, setPendingOddsChanges] = useState<
    Array<{ selectionId: string; previous: number; current: number }>
  >([]);

  const effectiveMode: 'SINGLE' | 'ACCUMULATOR' | 'SINGLES' | 'SYSTEM' | 'BET_BUILDER' =
    items.length <= 1
      ? 'SINGLE'
      : isBetBuilder
        ? 'BET_BUILDER'
        : betMode === 'SYSTEM' && items.length < 3
          ? 'ACCUMULATOR'
          : betMode;

  const systemSummary = useMemo(() => {
    if (effectiveMode !== 'SYSTEM' || items.length < 3) return null;
    try {
      const summary = calculateSystemBetSummary(
        items.map((i) => i.oddsScaled),
        BigInt(Math.max(0, stakeKobo)),
        systemRule,
      );
      return {
        combinationCount: summary.combinationCount,
        totalStakeKobo: Number(summary.totalStakeMinor),
        maxPotentialPayoutKobo: Number(summary.maxPotentialPayoutMinor),
      };
    } catch {
      return null;
    }
  }, [effectiveMode, items, stakeKobo, systemRule]);

  const singlesPotentialPayoutKobo = useMemo(() => {
    if (items.length === 0 || stakeKobo <= 0) return 0;
    const perStake = BigInt(stakeKobo);
    let total = 0n;
    for (const item of items) {
      total += calculatePotentialPayoutKobo(perStake, [item.oddsScaled]);
    }
    return Number(total);
  }, [items, stakeKobo]);

  useEffect(() => {
    if (items.length === 0) {
      setValidationIssues([]);
      setPendingOddsChanges([]);
      setErrorMsg(null);
      return;
    }
    const validateType =
      effectiveMode === 'SINGLES'
        ? 'SINGLE'
        : effectiveMode;
    const timer = setTimeout(() => {
      void validateBetSlip(
        items.map((i) => ({
          eventId: i.eventId,
          marketId: i.marketId,
          selectionId: i.selectionId,
          expectedOddsScaled: i.oddsScaled,
        })),
        stakeKobo,
        {
          betType: validateType,
          systemRule: effectiveMode === 'SYSTEM' ? systemRule : undefined,
        },
      )
        .then((res) => {
          setValidationIssues(res.issues);
          setPendingOddsChanges(res.hasOddsChanges ? res.oddsChanges : []);
        })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [items, stakeKobo, effectiveMode, systemRule]);

  const handleAcceptOddsUpdates = () => {
    if (pendingOddsChanges.length === 0) return;
    const updates: Record<string, number> = {};
    for (const chg of pendingOddsChanges) {
      updates[chg.selectionId] = chg.current;
    }
    updateSelectionOdds(updates);
    setPendingOddsChanges([]);
    setErrorMsg(null);
  };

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
    if (!acceptOddsChanges && pendingOddsChanges.length > 0) {
      setErrorMsg('Please accept the updated odds before placing your bet.');
      return;
    }
    if (stakeKobo < minStakeMinor) {
      setErrorMsg(`Minimum stake is ${formatAmount(minStakeMinor, user.wallet?.currency || currency)}.`);
      return;
    }

    setSubmitting(true);
    try {
      const makeKey = (suffix = '') =>
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `${crypto.randomUUID()}${suffix}`
          : `slip-${Date.now()}-${Math.random().toString(36).slice(2)}${suffix}`;

      if (effectiveMode === 'SINGLES' && items.length >= 2) {
        const refs: string[] = [];
        for (let idx = 0; idx < items.length; idx++) {
          const item = items[idx];
          const res = await placeBet({
            idempotencyKey: makeKey(`-${idx}`),
            stakeKobo,
            betType: 'SINGLE',
            acceptOddsChanges,
            selections: [
              {
                eventId: item.eventId,
                marketId: item.marketId,
                selectionId: item.selectionId,
                expectedOddsScaled: item.oddsScaled,
              },
            ],
          });
          if (res.wallet) {
            updateWallet(res.wallet as WalletSummary);
          }
          refs.push(res.bet.reference);
          removeSelection(item.selectionId);
        }
        setPlacedRef(refs.join(', '));
        pushToast('Single Bets Placed!', `${refs.length} tickets accepted.`, 'success');
      } else {
        const res = await placeBet({
          idempotencyKey: makeKey(),
          stakeKobo: effectiveMode === 'SYSTEM' && systemSummary ? systemSummary.totalStakeKobo : stakeKobo,
          betType:
            effectiveMode === 'SYSTEM'
              ? 'SYSTEM'
              : effectiveMode === 'BET_BUILDER'
                ? 'BET_BUILDER'
                : items.length === 1
                  ? 'SINGLE'
                  : 'ACCUMULATOR',
          ...(effectiveMode === 'SYSTEM'
            ? { systemRule, stakePerComboKobo: stakeKobo }
            : {}),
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
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 && Array.isArray(err.data?.oddsChanges)) {
          const rawChanges = err.data.oddsChanges as Array<{
            selectionId: string;
            expected: number;
            current: number;
          }>;
          setPendingOddsChanges(
            rawChanges.map((c) => ({
              selectionId: c.selectionId,
              previous: c.expected,
              current: c.current,
            })),
          );
        }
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
          {items.length <= 1 ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB020]/15 px-3 py-1 text-[11px] font-bold text-[#FFB020] border border-[#FFB020]/35">
              Single Bet
            </div>
          ) : effectiveMode === 'BET_BUILDER' ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB020]/15 px-3 py-1 text-[11px] font-bold text-[#FFB020] border border-[#FFB020]/35">
              <Layers className="h-3.5 w-3.5" /> Same-Game Bet Builder ({items.length} Legs)
            </div>
          ) : (
            <div className="space-y-2">
              <div className={`grid ${items.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 rounded-xl bg-[#101C35] p-1 border border-[#2D3F61]`}>
                <button
                  type="button"
                  onClick={() => setBetMode('ACCUMULATOR')}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition flex items-center justify-center gap-1 ${
                    effectiveMode === 'ACCUMULATOR'
                      ? 'bg-[#00E676] text-[#101C35]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3 w-3" /> Acca ({items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBetMode('SINGLES')}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    effectiveMode === 'SINGLES'
                      ? 'bg-[#00E676] text-[#101C35]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Singles ({items.length}x)
                </button>
                {items.length >= 3 && (
                  <button
                    type="button"
                    onClick={() => setBetMode('SYSTEM')}
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                      effectiveMode === 'SYSTEM'
                        ? 'bg-[#FFB020] text-[#101C35]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    System
                  </button>
                )}
              </div>

              {effectiveMode === 'SYSTEM' && (
                <select
                  value={systemRule}
                  onChange={(e) => setSystemRule(e.target.value as SystemBetRule)}
                  className="w-full rounded-xl border border-[#2D3F61] bg-[#101C35] px-2.5 py-2 text-[11px] font-semibold text-white"
                >
                  {SYSTEM_RULES.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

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
                      {formatOddsDisplay(item.oddsScaled)}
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

          {pendingOddsChanges.length > 0 && !acceptOddsChanges && (
            <div className="rounded-xl border border-[#FFB020]/50 bg-[#FFB020]/15 p-3 text-xs text-amber-100 space-y-2">
              <div className="font-bold text-[#FFB020]">Odds Updated — Confirmation Required</div>
              <div className="space-y-1 text-[11px]">
                {pendingOddsChanges.map((chg) => {
                  const sel = items.find((i) => i.selectionId === chg.selectionId);
                  return (
                    <div key={chg.selectionId} className="flex justify-between gap-2">
                      <span className="truncate text-slate-200">
                        {sel?.selectionName || chg.selectionId}
                      </span>
                      <span className="font-bold tabular-nums shrink-0 text-white">
                        {formatOddsDisplay(chg.previous)} →{' '}
                        <span className="text-[#00E676]">{formatOddsDisplay(chg.current)}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleAcceptOddsUpdates}
                className="w-full rounded-lg bg-[#FFB020] px-3 py-1.5 text-[11px] font-extrabold text-[#101C35] hover:opacity-90 transition"
              >
                Accept Updated Odds
              </button>
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-[#2D3F61]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                {effectiveMode === 'SINGLES' && items.length >= 2
                  ? `Stake per Single (${user?.wallet?.currency || currency})`
                  : effectiveMode === 'SYSTEM'
                    ? `Stake per Combo (${user?.wallet?.currency || currency})`
                    : `Stake (${user?.wallet?.currency || currency})`}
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
              {effectiveMode === 'SINGLES' && items.length >= 2 ? (
                <div className="flex justify-between">
                  <span className="text-slate-300">Total Stake ({items.length} Singles)</span>
                  <span className="font-extrabold text-[#FFB020] tabular-nums">
                    {formatAmount(stakeKobo * items.length, user?.wallet?.currency)}
                  </span>
                </div>
              ) : effectiveMode === 'SYSTEM' && systemSummary ? (
                <div className="flex justify-between">
                  <span className="text-slate-300">Total Stake ({systemSummary.combinationCount} Combos)</span>
                  <span className="font-extrabold text-[#FFB020] tabular-nums">
                    {formatAmount(systemSummary.totalStakeKobo, user?.wallet?.currency)}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Total Odds</span>
                    <span className="font-extrabold text-[#FFB020] tabular-nums">
                      {formatOddsDisplay(combinedOddsScaled)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Implied Probability</span>
                    <span className="font-semibold text-slate-200 tabular-nums">
                      {calculateImpliedProbabilityPct(combinedOddsScaled)}%
                    </span>
                  </div>
                </>
              )}
              {(() => {
                const payoutMinor =
                  effectiveMode === 'SINGLES' && items.length >= 2
                    ? singlesPotentialPayoutKobo
                    : effectiveMode === 'SYSTEM' && systemSummary
                      ? systemSummary.maxPotentialPayoutKobo
                      : potentialPayoutKobo;
                const totalStakeMinor =
                  effectiveMode === 'SINGLES' && items.length >= 2
                    ? stakeKobo * items.length
                    : effectiveMode === 'SYSTEM' && systemSummary
                      ? systemSummary.totalStakeKobo
                      : stakeKobo;
                const profitMinor = Number(
                  calculatePotentialProfitMinor(
                    BigInt(Math.max(0, totalStakeMinor)),
                    BigInt(Math.max(0, payoutMinor)),
                  ),
                );
                return (
                  <>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Net Profit</span>
                      <span className="font-bold text-slate-200 tabular-nums">
                        {formatAmount(profitMinor, user?.wallet?.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm items-baseline">
                      <span className="text-white font-semibold">
                        {effectiveMode === 'SYSTEM' ? 'Max Potential Return' : 'Potential Return'}
                      </span>
                      <span className="font-black text-base text-[#00E676] tabular-nums">
                        {formatAmount(payoutMinor, user?.wallet?.currency)}
                      </span>
                    </div>
                  </>
                );
              })()}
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
                  (!acceptOddsChanges && pendingOddsChanges.length > 0) ||
                  stakeKobo < minStakeMinor ||
                  (effectiveMode === 'SYSTEM' && (!systemSummary || systemSummary.combinationCount === 0)) ||
                  isJurisdictionRestricted
                }
                onClick={handlePlaceBet}
                className="icz-btn-primary w-full py-3 text-sm"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting
                  ? 'Validating & Placing Bet...'
                  : effectiveMode === 'SINGLES' && items.length >= 2
                    ? `Place ${items.length} Single Bets`
                    : effectiveMode === 'SYSTEM' && systemSummary
                      ? `Place System Bet (${systemSummary.combinationCount}x)`
                      : effectiveMode === 'BET_BUILDER'
                        ? 'Place Bet Builder'
                        : 'Place Demo Bet'}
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
