// ==============================================================================
// ICZPLAY Shared Domain Types, Money (Integer Kobo) & Odds Helpers
// Zero floating-point arithmetic for financial or odds calculations.
// ==============================================================================

export const CURRENCY_CODE = 'NGN';
export const CURRENCY_SYMBOL = '₦';
export const KOBO_PER_NAIRA = 100;

/**
 * Convert Naira input (e.g. 1000 or 1000.50) to integer kobo without float drift.
 */
export function nairaToKobo(naira: number | string): number {
  const str = typeof naira === 'number' ? naira.toFixed(2) : String(naira).trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(str)) {
    throw new Error(`Invalid Naira amount: ${naira}`);
  }
  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [whole, frac = ''] = unsigned.split('.');
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
  return negative ? -kobo : kobo;
}

export function koboToNaira(kobo: number | bigint): number {
  return Number(kobo) / 100;
}

export function formatNGN(kobo: number | bigint, showDecimals = true): string {
  const value = Number(kobo) / 100;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}

/**
 * Odds are stored as integer scaled by 100 (e.g., 1.80 -> 180, 2.00 -> 200).
 */
export function formatOdds(oddsScaled: number): string {
  return (oddsScaled / 100).toFixed(2);
}

/**
 * Compute exact combined odds scaled by 100 using BigInt (rounded half-up to nearest 0.01).
 * Example: [180, 200, 150] -> 540 (5.40)
 */
export function calculateCombinedOddsScaled(oddsScaledList: number[]): number {
  if (oddsScaledList.length === 0) return 100;
  let numerator = 1n;
  for (const o of oddsScaledList) {
    if (!Number.isInteger(o) || o < 100) {
      throw new Error(`Invalid oddsScaled value: ${o}`);
    }
    numerator *= BigInt(o);
  }
  const scaleOut = 100n;
  const denominator = 100n ** BigInt(oddsScaledList.length);
  // (numerator * 100 + denominator / 2) / denominator
  const combined = (numerator * scaleOut + denominator / 2n) / denominator;
  return Number(combined);
}

/**
 * Compute exact potential payout in kobo using BigInt (floor to nearest kobo).
 * Example: stake 100_000 kobo (₦1,000), odds [180, 200, 150] -> 540_000 kobo (₦5,400).
 */
export function calculatePotentialPayoutKobo(
  stakeKobo: number | bigint,
  oddsScaledList: number[],
): bigint {
  const stake = BigInt(stakeKobo);
  if (stake <= 0n || oddsScaledList.length === 0) return 0n;
  let numerator = stake;
  for (const o of oddsScaledList) {
    if (!Number.isInteger(o) || o < 100) {
      throw new Error(`Invalid oddsScaled value: ${o}`);
    }
    numerator *= BigInt(o);
  }
  const denominator = 100n ** BigInt(oddsScaledList.length);
  return numerator / denominator;
}

// ==============================================================================
// Enums & Domain Constants
// ==============================================================================

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  RESTRICTED = 'RESTRICTED',
  SELF_EXCLUDED = 'SELF_EXCLUDED',
  CLOSED = 'CLOSED',
}

export enum KycStatus {
  UNVERIFIED = 'UNVERIFIED',
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export enum EventStatus {
  UPCOMING = 'UPCOMING',
  LIVE = 'LIVE',
  FINISHED = 'FINISHED',
  CANCELLED = 'CANCELLED',
  POSTPONED = 'POSTPONED',
  ABANDONED = 'ABANDONED',
}

export enum MarketStatus {
  OPEN = 'OPEN',
  SUSPENDED = 'SUSPENDED',
  CLOSED = 'CLOSED',
  SETTLED = 'SETTLED',
}

export enum SelectionStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  WON = 'WON',
  LOST = 'LOST',
  VOID = 'VOID',
}

export enum MarketType {
  MATCH_WINNER_1X2 = '1X2',
  OVER_UNDER = 'OVER_UNDER',
  BTTS = 'BTTS',
  DOUBLE_CHANCE = 'DOUBLE_CHANCE',
  CORRECT_SCORE = 'CORRECT_SCORE',
  HALF_TIME_RESULT = 'HALF_TIME_RESULT',
  DRAW_NO_BET = 'DRAW_NO_BET',
  ASIAN_HANDICAP = 'ASIAN_HANDICAP',
  TOTAL_CORNERS = 'TOTAL_CORNERS',
  TOTAL_CARDS = 'TOTAL_CARDS',
  MONEYLINE = 'MONEYLINE',
  POINT_SPREAD = 'POINT_SPREAD',
}

export enum BetType {
  SINGLE = 'SINGLE',
  MULTIPLE = 'MULTIPLE',
  ACCUMULATOR = 'ACCUMULATOR',
}

export enum BetStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  WON = 'WON',
  LOST = 'LOST',
  VOID = 'VOID',
  CANCELLED = 'CANCELLED',
  SETTLED = 'SETTLED',
  REQUIRES_REVIEW = 'REQUIRES_REVIEW',
}

export enum TransactionType {
  DEMO_DEPOSIT = 'DEMO_DEPOSIT',
  DEPOSIT = 'DEPOSIT',
  BET_RESERVE = 'BET_RESERVE',
  BET_WIN = 'BET_WIN',
  BET_LOSS = 'BET_LOSS',
  BET_VOID_REFUND = 'BET_VOID_REFUND',
  SETTLEMENT_ADJUSTMENT = 'SETTLEMENT_ADJUSTMENT',
  WITHDRAWAL_RESERVE = 'WITHDRAWAL_RESERVE',
  WITHDRAWAL_FINALIZE = 'WITHDRAWAL_FINALIZE',
  WITHDRAWAL_REVERSAL = 'WITHDRAWAL_REVERSAL',
  PROMO_BONUS = 'PROMO_BONUS',
}

export enum DepositWithdrawalStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REJECTED = 'REJECTED',
  REVERSED = 'REVERSED',
}

export enum AdminRoleCode {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OPERATIONS_MANAGER = 'OPERATIONS_MANAGER',
  FINANCE_MANAGER = 'FINANCE_MANAGER',
  RISK_MANAGER = 'RISK_MANAGER',
  CUSTOMER_SUPPORT = 'CUSTOMER_SUPPORT',
  COMPLIANCE_OFFICER = 'COMPLIANCE_OFFICER',
  TECHNICAL_ADMIN = 'TECHNICAL_ADMIN',
}

export const ADMIN_PERMISSIONS = {
  CUSTOMERS_READ: 'customers:read',
  CUSTOMERS_MANAGE: 'customers:manage',
  KYC_REVIEW: 'kyc:review',
  SPORTS_MANAGE: 'sports:manage',
  BETS_READ: 'bets:read',
  SETTLEMENTS_OVERRIDE: 'settlements:override',
  FINANCE_READ: 'finance:read',
  FINANCE_APPROVE: 'finance:approve',
  RISK_MANAGE: 'risk:manage',
  PROMOTIONS_MANAGE: 'promotions:manage',
  SUPPORT_MANAGE: 'support:manage',
  EMPLOYEES_MANAGE: 'employees:manage',
  AUDIT_READ: 'audit:read',
  SETTINGS_MANAGE: 'settings:manage',
} as const;

export type AdminPermissionCode =
  (typeof ADMIN_PERMISSIONS)[keyof typeof ADMIN_PERMISSIONS];

export interface BetSlipSelectionDto {
  eventId: string;
  marketId: string;
  selectionId: string;
  expectedOddsScaled?: number;
}
