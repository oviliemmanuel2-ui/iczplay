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
) {
  return apiFetch<{
    valid: boolean;
    hasOddsChanges: boolean;
    issues: string[];
    oddsChanges: Array<{ selectionId: string; previous: number; current: number }>;
    combinedOddsScaled: number;
    potentialPayoutKobo: number;
  }>('/betslip/validate', {
    method: 'POST',
    body: JSON.stringify({ items, stakeKobo }),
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
  betType: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR';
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
