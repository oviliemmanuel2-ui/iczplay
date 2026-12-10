import type { SystemBetRule } from '@iczplay/shared';
import { apiFetch } from './api';

export interface PlacedBet {
  id: string;
  reference: string;
  betType: string;
  status: string;
  stakeKobo: number;
  combinedOddsScaled: number;
  potentialPayoutKobo: number;
  payoutKobo: number;
  cashOutKobo?: number | null;
  partialCashOutKobo?: number;
  cashedOutAt?: string | null;
  systemConfigJson?: string | null;
  isDemo: boolean;
  settledAt: string | null;
  createdAt: string;
  selections: Array<{
    id: string;
    eventId: string;
    eventName: string;
    marketName: string;
    selectionName: string;
    selectionCode: string;
    oddsScaled: number;
    status: string;
    event?: { status: string; homeScore: number; awayScore: number; startTime: string };
  }>;
}

export async function validateBetSlip(
  items: Array<{ eventId: string; marketId: string; selectionId: string; expectedOddsScaled?: number }>,
  stakeKobo: number,
  options?: {
    betType?: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR' | 'SYSTEM' | 'BET_BUILDER';
    systemRule?: SystemBetRule;
  },
) {
  return apiFetch<{
    valid: boolean;
    hasOddsChanges: boolean;
    issues: string[];
    oddsChanges: Array<{ selectionId: string; previous: number; current: number }>;
    combinedOddsScaled: number;
    impliedProbabilityPct?: number;
    potentialPayoutKobo: number;
    potentialProfitKobo?: number;
    systemSummary?: {
      systemRule: SystemBetRule;
      combinationCount: number;
      totalStakeKobo: number;
      maxPotentialPayoutKobo: number;
    };
  }>('/betslip/validate', {
    method: 'POST',
    body: JSON.stringify({
      items,
      stakeKobo,
      ...(options?.betType ? { betType: options.betType } : {}),
      ...(options?.systemRule ? { systemRule: options.systemRule } : {}),
    }),
  });
}

export async function syncBetSlipToServer(
  stakeKobo: number,
  items: Array<{ eventId: string; marketId: string; selectionId: string }>,
) {
  return apiFetch('/betslip', {
    method: 'PUT',
    auth: true,
    body: JSON.stringify({ stakeKobo, items }),
  });
}

export async function placeBet(payload: {
  idempotencyKey: string;
  stakeKobo: number;
  betType: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR' | 'SYSTEM' | 'BET_BUILDER';
  systemRule?: SystemBetRule;
  stakePerComboKobo?: number;
  acceptOddsChanges: boolean;
  selections: Array<{
    eventId: string;
    marketId: string;
    selectionId: string;
    expectedOddsScaled: number;
  }>;
}) {
  return apiFetch<{ idempotentReplay: boolean; bet: PlacedBet; wallet: unknown }>('/bets', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function fetchMyBets(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<PlacedBet[]>(`/bets${qs}`, { auth: true });
}

export async function fetchCashOutQuote(betId: string) {
  return apiFetch<{
    betId: string;
    eligible: boolean;
    reason: string | null;
    cashOutOfferKobo: number;
    remainingStakeKobo?: number;
    partialOptions?: number[];
  }>(`/bets/${encodeURIComponent(betId)}/cashout-quote`, { auth: true });
}

export async function executeCashOut(betId: string, partialPercent = 100) {
  return apiFetch<{
    bet: PlacedBet;
    wallet: unknown;
    cashOutOfferKobo: number;
    isPartial?: boolean;
  }>(`/bets/${encodeURIComponent(betId)}/cashout`, {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ partialPercent }),
  });
}
