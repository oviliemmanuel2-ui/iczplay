// ==============================================================================
// ICZPLAY Shared Domain Types, Multi-Currency Minor-Unit Money & Odds Helpers
// Zero floating-point arithmetic for financial or odds calculations.
// ==============================================================================

export const DEFAULT_CURRENCY_CODE = 'USD';
export const CURRENCY_CODE = 'NGN'; // Backwards-compatible default constant
export const CURRENCY_SYMBOL = '₦';
export const KOBO_PER_NAIRA = 100;

export type WorldRegion =
  | 'AFRICA'
  | 'EUROPE'
  | 'NORTH_AMERICA'
  | 'SOUTH_AMERICA'
  | 'ASIA'
  | 'MIDDLE_EAST'
  | 'OCEANIA';

export type JurisdictionStatus =
  | 'DEMO_ONLY'
  | 'LICENSED'
  | 'RESTRICTED'
  | 'PENDING_LICENSE';

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  decimals: number;
  locale: string;
  /** Exchange rate relative to 1 USD scaled by 1,000,000 (1 USD = 1_000_000n) */
  rateToUsdScaled6: number;
  minStakeMinor: number;
  maxStakeMinor: number;
  maxPayoutMinor: number;
  minDepositMinor: number;
  maxWithdrawalMinor: number;
  quickStakesMajor: number[];
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    decimals: 2,
    locale: 'en-US',
    rateToUsdScaled6: 1_000_000,
    minStakeMinor: 100, // $1.00
    maxStakeMinor: 5_000_000, // $50,000
    maxPayoutMinor: 50_000_000, // $500,000
    minDepositMinor: 500, // $5.00
    maxWithdrawalMinor: 2_000_000, // $20,000
    quickStakesMajor: [5, 10, 25, 50, 100],
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    decimals: 2,
    locale: 'en-IE',
    rateToUsdScaled6: 920_000,
    minStakeMinor: 100,
    maxStakeMinor: 5_000_000,
    maxPayoutMinor: 50_000_000,
    minDepositMinor: 500,
    maxWithdrawalMinor: 2_000_000,
    quickStakesMajor: [5, 10, 25, 50, 100],
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    decimals: 2,
    locale: 'en-GB',
    rateToUsdScaled6: 790_000,
    minStakeMinor: 100,
    maxStakeMinor: 5_000_000,
    maxPayoutMinor: 50_000_000,
    minDepositMinor: 500,
    maxWithdrawalMinor: 2_000_000,
    quickStakesMajor: [5, 10, 25, 50, 100],
  },
  NGN: {
    code: 'NGN',
    symbol: '₦',
    name: 'Nigerian Naira',
    decimals: 2,
    locale: 'en-NG',
    rateToUsdScaled6: 1_550_000_000,
    minStakeMinor: 10_000, // ₦100
    maxStakeMinor: 500_000_000,
    maxPayoutMinor: 5_000_000_000,
    minDepositMinor: 50_000,
    maxWithdrawalMinor: 200_000_000,
    quickStakesMajor: [500, 1000, 2500, 5000, 10000],
  },
  GHS: {
    code: 'GHS',
    symbol: '₵',
    name: 'Ghanaian Cedi',
    decimals: 2,
    locale: 'en-GH',
    rateToUsdScaled6: 15_500_000,
    minStakeMinor: 500,
    maxStakeMinor: 10_000_000,
    maxPayoutMinor: 100_000_000,
    minDepositMinor: 1000,
    maxWithdrawalMinor: 5_000_000,
    quickStakesMajor: [10, 25, 50, 100, 250],
  },
  KES: {
    code: 'KES',
    symbol: 'KSh',
    name: 'Kenyan Shilling',
    decimals: 2,
    locale: 'en-KE',
    rateToUsdScaled6: 129_000_000,
    minStakeMinor: 5_000,
    maxStakeMinor: 50_000_000,
    maxPayoutMinor: 500_000_000,
    minDepositMinor: 10_000,
    maxWithdrawalMinor: 25_000_000,
    quickStakesMajor: [100, 250, 500, 1000, 2500],
  },
  ZAR: {
    code: 'ZAR',
    symbol: 'R',
    name: 'South African Rand',
    decimals: 2,
    locale: 'en-ZA',
    rateToUsdScaled6: 18_200_000,
    minStakeMinor: 1_000,
    maxStakeMinor: 20_000_000,
    maxPayoutMinor: 200_000_000,
    minDepositMinor: 5_000,
    maxWithdrawalMinor: 10_000_000,
    quickStakesMajor: [25, 50, 100, 250, 500],
  },
  CAD: {
    code: 'CAD',
    symbol: 'CA$',
    name: 'Canadian Dollar',
    decimals: 2,
    locale: 'en-CA',
    rateToUsdScaled6: 1_380_000,
    minStakeMinor: 100,
    maxStakeMinor: 5_000_000,
    maxPayoutMinor: 50_000_000,
    minDepositMinor: 1000,
    maxWithdrawalMinor: 2_500_000,
    quickStakesMajor: [5, 10, 25, 50, 100],
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    name: 'Australian Dollar',
    decimals: 2,
    locale: 'en-AU',
    rateToUsdScaled6: 1_540_000,
    minStakeMinor: 100,
    maxStakeMinor: 5_000_000,
    maxPayoutMinor: 50_000_000,
    minDepositMinor: 1000,
    maxWithdrawalMinor: 2_500_000,
    quickStakesMajor: [5, 10, 25, 50, 100],
  },
  BRL: {
    code: 'BRL',
    symbol: 'R$',
    name: 'Brazilian Real',
    decimals: 2,
    locale: 'pt-BR',
    rateToUsdScaled6: 5_800_000,
    minStakeMinor: 500,
    maxStakeMinor: 10_000_000,
    maxPayoutMinor: 100_000_000,
    minDepositMinor: 2000,
    maxWithdrawalMinor: 5_000_000,
    quickStakesMajor: [10, 25, 50, 100, 250],
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    name: 'UAE Dirham',
    decimals: 2,
    locale: 'en-AE',
    rateToUsdScaled6: 3_672_500,
    minStakeMinor: 500,
    maxStakeMinor: 10_000_000,
    maxPayoutMinor: 100_000_000,
    minDepositMinor: 2000,
    maxWithdrawalMinor: 5_000_000,
    quickStakesMajor: [10, 25, 50, 100, 250],
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    decimals: 2,
    locale: 'en-IN',
    rateToUsdScaled6: 84_500_000,
    minStakeMinor: 5_000,
    maxStakeMinor: 50_000_000,
    maxPayoutMinor: 500_000_000,
    minDepositMinor: 20_000,
    maxWithdrawalMinor: 20_000_000,
    quickStakesMajor: [100, 250, 500, 1000, 2500],
  },
};

export type CurrencyCode = keyof typeof SUPPORTED_CURRENCIES | string;

export function getCurrencyConfig(currencyCode?: string): CurrencyConfig {
  const code = (currencyCode || DEFAULT_CURRENCY_CODE).trim().toUpperCase();
  return (
    SUPPORTED_CURRENCIES[code] || {
      code,
      symbol: code,
      name: code,
      decimals: 2,
      locale: 'en-US',
      rateToUsdScaled6: 1_000_000,
      minStakeMinor: 100,
      maxStakeMinor: 5_000_000,
      maxPayoutMinor: 50_000_000,
      minDepositMinor: 500,
      maxWithdrawalMinor: 2_000_000,
      quickStakesMajor: [5, 10, 25, 50, 100],
    }
  );
}

/**
 * Convert major currency input (e.g. 19.99 USD or 1000 NGN) to integer minor units
 * (cents/kobo/pesewas) without floating-point drift.
 */
export function majorToMinorUnits(amount: number | string, currencyCode = DEFAULT_CURRENCY_CODE): number {
  const cfg = getCurrencyConfig(currencyCode);
  const decimals = cfg.decimals;
  const scale = 10 ** decimals;

  const str =
    typeof amount === 'number' ? amount.toFixed(decimals) : String(amount).trim();

  const pattern = decimals > 0 ? new RegExp(`^-?\\d+(\\.\\d{1,${decimals}})?$`) : /^-?\d+$/;
  if (!pattern.test(str)) {
    throw new Error(`Invalid ${cfg.code} amount: ${amount}`);
  }

  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [whole, frac = ''] = unsigned.split('.');
  const minor = Number(whole) * scale + (decimals > 0 ? Number(frac.padEnd(decimals, '0')) : 0);
  return negative ? -minor : minor;
}

export function minorToMajorUnits(
  minorUnits: number | bigint,
  currencyCode = DEFAULT_CURRENCY_CODE,
): number {
  const cfg = getCurrencyConfig(currencyCode);
  return Number(minorUnits) / 10 ** cfg.decimals;
}

export function formatMoney(
  minorUnits: number | bigint,
  currencyCode = DEFAULT_CURRENCY_CODE,
  showDecimals = true,
): string {
  const cfg = getCurrencyConfig(currencyCode);
  const value = Number(minorUnits) / 10 ** cfg.decimals;
  const digits = showDecimals ? cfg.decimals : 0;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `${cfg.symbol}${value.toFixed(digits)}`;
  }
}

/**
 * Convert minor units between two currencies using integer BigInt arithmetic and
 * scaled-by-1,000,000 USD reference rates (rounded half-up).
 */
export function convertMinorUnits(
  amountMinor: bigint,
  fromRateToUsdScaled6: bigint,
  toRateToUsdScaled6: bigint,
  fromDecimals = 2,
  toDecimals = 2,
): bigint {
  if (amountMinor <= 0n) return 0n;
  if (fromRateToUsdScaled6 <= 0n || toRateToUsdScaled6 <= 0n) {
    throw new Error('Exchange rates must be strictly positive');
  }
  const fromScale = 10n ** BigInt(fromDecimals);
  const toScale = 10n ** BigInt(toDecimals);
  const numerator = amountMinor * toRateToUsdScaled6 * toScale;
  const denominator = fromRateToUsdScaled6 * fromScale;
  return (numerator + denominator / 2n) / denominator;
}

/**
 * Convert Naira input (e.g. 1000 or 1000.50) to integer kobo without float drift.
 */
export function nairaToKobo(naira: number | string): number {
  return majorToMinorUnits(naira, 'NGN');
}

export function koboToNaira(kobo: number | bigint): number {
  return minorToMajorUnits(kobo, 'NGN');
}

export function formatNGN(kobo: number | bigint, showDecimals = true): string {
  return formatMoney(kobo, 'NGN', showDecimals);
}

export type OddsFormat =
  | 'DECIMAL'
  | 'FRACTIONAL'
  | 'AMERICAN'
  | 'HONG_KONG'
  | 'MALAY'
  | 'INDONESIAN';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Odds are stored as integer scaled by 100 (e.g., 1.80 -> 180, 2.00 -> 200).
 */
export function formatOdds(oddsScaled: number): string {
  return (oddsScaled / 100).toFixed(2);
}

export function formatOddsByFormat(oddsScaled: number, format: OddsFormat = 'DECIMAL'): string {
  if (!Number.isFinite(oddsScaled) || oddsScaled <= 100) {
    if (format === 'FRACTIONAL') return '1/100';
    if (format === 'AMERICAN') return '-10000';
    if (format === 'HONG_KONG' || format === 'MALAY') return '0.01';
    if (format === 'INDONESIAN') return '-100.00';
    return '1.01';
  }
  if (format === 'DECIMAL') {
    return (oddsScaled / 100).toFixed(2);
  }
  if (format === 'FRACTIONAL') {
    const num = Math.round(oddsScaled - 100);
    const den = 100;
    const divisor = gcd(num, den);
    return `${num / divisor}/${den / divisor}`;
  }
  if (format === 'HONG_KONG') {
    return ((oddsScaled - 100) / 100).toFixed(2);
  }
  if (format === 'MALAY') {
    if (oddsScaled <= 200) {
      return ((oddsScaled - 100) / 100).toFixed(2);
    }
    return (-100 / Math.max(1, oddsScaled - 100)).toFixed(2);
  }
  if (format === 'INDONESIAN') {
    if (oddsScaled >= 200) {
      return `+${((oddsScaled - 100) / 100).toFixed(2)}`;
    }
    return (-100 / Math.max(1, oddsScaled - 100)).toFixed(2);
  }
  // AMERICAN
  if (oddsScaled >= 200) {
    return `+${Math.round(oddsScaled - 100)}`;
  }
  const ml = Math.max(100, Math.round(10000 / Math.max(1, oddsScaled - 100)));
  return `-${ml}`;
}

export function calculateImpliedProbabilityPct(oddsScaled: number): number {
  if (!Number.isFinite(oddsScaled) || oddsScaled <= 100) return 99.0;
  return Math.round((10000 / oddsScaled) * 10) / 10;
}

export function calculatePotentialProfitMinor(stakeMinor: bigint, payoutMinor: bigint): bigint {
  return payoutMinor > stakeMinor ? payoutMinor - stakeMinor : 0n;
}

export function getDefaultOddsFormatForCountry(isoCode: string): OddsFormat {
  const code = (isoCode || '').trim().toUpperCase();
  if (code === 'US') return 'AMERICAN';
  if (code === 'GB' || code === 'IE') return 'FRACTIONAL';
  return 'DECIMAL';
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
  const combined = (numerator * scaleOut + denominator / 2n) / denominator;
  return Number(combined);
}

/**
 * Compute exact potential payout in minor currency units using BigInt (floor to nearest minor unit).
 * Example: stake 100_000 (1,000.00), odds [180, 200, 150] -> 540_000 (5,400.00).
 */
export type SystemBetRule =
  | 'DOUBLES'
  | 'TREBLES'
  | 'TRIXIE'
  | 'PATENT'
  | 'YANKEE'
  | 'LUCKY_15'
  | 'CANADIAN'
  | 'LUCKY_31'
  | 'HEINZ'
  | 'LUCKY_63'
  | 'SUPER_HEINZ'
  | 'GOLIATH'
  | 'ROUND_ROBIN';

export function generateCombinations<T>(items: T[], k: number): T[][] {
  if (k <= 0 || k > items.length) return [];
  if (k === items.length) return [items.slice()];
  if (k === 1) return items.map((item) => [item]);

  const result: T[][] = [];
  const walk = (start: number, current: T[]) => {
    if (current.length === k) {
      result.push(current.slice());
      return;
    }
    for (let i = start; i <= items.length - (k - current.length); i++) {
      current.push(items[i]);
      walk(i + 1, current);
      current.pop();
    }
  };
  walk(0, []);
  return result;
}

export function getSystemCombinationSizes(rule: SystemBetRule, selectionCount: number): number[] {
  if (rule === 'DOUBLES') return selectionCount >= 3 ? [2] : [];
  if (rule === 'TREBLES') return selectionCount >= 4 ? [3] : [];
  if (rule === 'TRIXIE') return selectionCount === 3 ? [2, 3] : [];
  if (rule === 'PATENT') return selectionCount === 3 ? [1, 2, 3] : [];
  if (rule === 'YANKEE') return selectionCount === 4 ? [2, 3, 4] : [];
  if (rule === 'LUCKY_15') return selectionCount === 4 ? [1, 2, 3, 4] : [];
  if (rule === 'CANADIAN') return selectionCount === 5 ? [2, 3, 4, 5] : [];
  if (rule === 'LUCKY_31') return selectionCount === 5 ? [1, 2, 3, 4, 5] : [];
  if (rule === 'HEINZ') return selectionCount === 6 ? [2, 3, 4, 5, 6] : [];
  if (rule === 'LUCKY_63') return selectionCount === 6 ? [1, 2, 3, 4, 5, 6] : [];
  if (rule === 'SUPER_HEINZ') return selectionCount === 7 ? [2, 3, 4, 5, 6, 7] : [];
  if (rule === 'GOLIATH') return selectionCount === 8 ? [2, 3, 4, 5, 6, 7, 8] : [];
  if (rule === 'ROUND_ROBIN') return selectionCount >= 3 ? [2, selectionCount] : [];
  return [];
}

const INCOMPATIBLE_MARKET_PAIRS: ReadonlySet<string> = new Set([
  '1X2|DOUBLE_CHANCE',
  '1X2|DRAW_NO_BET',
  '1X2|MONEYLINE',
  'DOUBLE_CHANCE|DRAW_NO_BET',
  'CORRECT_SCORE|1X2',
  'CORRECT_SCORE|BTTS',
  'CORRECT_SCORE|OVER_UNDER',
  'WIN_TO_NIL|BTTS',
  'CLEAN_SHEET|CORRECT_SCORE',
]);

export function validateSameGameCompatibility(
  selections: Array<{ eventId: string; marketId: string; marketType: string; selectionCode?: string }>,
): { valid: boolean; reason?: string } {
  if (selections.length < 2) {
    return { valid: false, reason: 'Same Game Multi requires at least 2 selections' };
  }
  const eventIds = new Set(selections.map((s) => s.eventId));
  if (eventIds.size !== 1) {
    return { valid: false, reason: 'Same Game Multi selections must belong to the same match' };
  }
  const marketIds = new Set(selections.map((s) => s.marketId));
  if (marketIds.size !== selections.length) {
    return { valid: false, reason: 'Cannot combine multiple selections from the same market' };
  }

  const types = selections.map((s) => s.marketType);
  for (let i = 0; i < types.length; i++) {
    for (let j = i + 1; j < types.length; j++) {
      const a = types[i];
      const b = types[j];
      if (
        INCOMPATIBLE_MARKET_PAIRS.has(`${a}|${b}`) ||
        INCOMPATIBLE_MARKET_PAIRS.has(`${b}|${a}`)
      ) {
        return {
          valid: false,
          reason: `Markets ${a} and ${b} cannot be combined on the same match`,
        };
      }
    }
  }

  const hasDrawPick = selections.some((s) => s.selectionCode === 'DRAW');
  if (hasDrawPick && types.includes('DRAW_NO_BET')) {
    return {
      valid: false,
      reason: 'Draw selection is incompatible with Draw No Bet in Same Game Multi',
    };
  }

  return { valid: true };
}

export function calculatePartialCashOutMinor(params: {
  fullCashOutOfferMinor: bigint;
  stakeMinor: bigint;
  potentialPayoutMinor: bigint;
  partialPercent: number;
}): {
  cashOutMinor: bigint;
  settledStakeMinor: bigint;
  remainingStakeMinor: bigint;
  remainingPotentialPayoutMinor: bigint;
} {
  const pct = BigInt(Math.min(100, Math.max(10, Math.round(params.partialPercent))));
  const cashOutMinor = (params.fullCashOutOfferMinor * pct) / 100n;
  const settledStakeMinor = (params.stakeMinor * pct) / 100n;
  const remainingStakeMinor = params.stakeMinor > settledStakeMinor ? params.stakeMinor - settledStakeMinor : 0n;
  const remainingPotentialPayoutMinor =
    params.stakeMinor > 0n
      ? (params.potentialPayoutMinor * remainingStakeMinor) / params.stakeMinor
      : 0n;

  return {
    cashOutMinor,
    settledStakeMinor,
    remainingStakeMinor,
    remainingPotentialPayoutMinor,
  };
}

export function calculateEachWaySummary(
  stakePerPartMinor: bigint,
  winOddsScaled: number,
  placeFractionDenom = 4,
): {
  totalStakeMinor: bigint;
  placeOddsScaled: number;
  maxPayoutMinor: bigint;
} {
  if (stakePerPartMinor <= 0n || winOddsScaled < 101) {
    return { totalStakeMinor: 0n, placeOddsScaled: 100, maxPayoutMinor: 0n };
  }
  const denom = Math.max(2, placeFractionDenom);
  const placeOddsScaled = Math.max(101, 100 + Math.floor((winOddsScaled - 100) / denom));
  const winPayout = calculatePotentialPayoutKobo(stakePerPartMinor, [winOddsScaled]);
  const placePayout = calculatePotentialPayoutKobo(stakePerPartMinor, [placeOddsScaled]);
  return {
    totalStakeMinor: stakePerPartMinor * 2n,
    placeOddsScaled,
    maxPayoutMinor: winPayout + placePayout,
  };
}

export function calculateSystemBetSummary(
  oddsList: number[],
  stakePerComboMinor: bigint,
  rule: SystemBetRule,
): {
  combinationCount: number;
  totalStakeMinor: bigint;
  maxPotentialPayoutMinor: bigint;
  comboOddsScaledList: number[];
} {
  const sizes = getSystemCombinationSizes(rule, oddsList.length);
  const comboOddsScaledList: number[] = [];
  let maxPotentialPayoutMinor = 0n;

  for (const size of sizes) {
    const combos = generateCombinations(oddsList, size);
    for (const comboOdds of combos) {
      comboOddsScaledList.push(calculateCombinedOddsScaled(comboOdds));
      maxPotentialPayoutMinor += calculatePotentialPayoutKobo(stakePerComboMinor, comboOdds);
    }
  }

  const combinationCount = comboOddsScaledList.length;
  const totalStakeMinor = stakePerComboMinor * BigInt(combinationCount);

  return {
    combinationCount,
    totalStakeMinor,
    maxPotentialPayoutMinor,
    comboOddsScaledList,
  };
}

export function calculateCashOutOfferMinor(params: {
  stakeMinor: bigint;
  lockedCombinedOddsScaled: number;
  currentLiveCombinedOddsScaled: number;
  marginBps?: number;
  maxPayoutMinor: bigint;
}): bigint {
  const marginBps = params.marginBps ?? 500; // 5% standard bookmaker cash-out margin
  if (
    params.stakeMinor <= 0n ||
    params.lockedCombinedOddsScaled < 100 ||
    params.currentLiveCombinedOddsScaled < 100
  ) {
    return 0n;
  }
  const num =
    params.stakeMinor * BigInt(params.lockedCombinedOddsScaled) * BigInt(10000 - marginBps);
  const den = BigInt(params.currentLiveCombinedOddsScaled) * 10000n;
  const offer = num / den;
  if (offer <= 0n) return 0n;
  return offer > params.maxPayoutMinor ? params.maxPayoutMinor : offer;
}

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
// International Jurisdictions & Markets Catalog
// ==============================================================================

export interface CountrySeedConfig {
  isoCode: string;
  name: string;
  region: WorldRegion;
  defaultCurrency: string;
  defaultTimezone: string;
  defaultLanguage: string;
  minAge: number;
  bettingStatus: JurisdictionStatus;
  realMoneyAllowed: boolean;
  regulatoryNote: string;
}

export const DEFAULT_INTERNATIONAL_COUNTRIES: CountrySeedConfig[] = [
  // Europe
  {
    isoCode: 'GB',
    name: 'United Kingdom',
    region: 'EUROPE',
    defaultCurrency: 'GBP',
    defaultTimezone: 'Europe/London',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'UKGC licensing review required prior to real-money operations.',
  },
  {
    isoCode: 'IE',
    name: 'Ireland',
    region: 'EUROPE',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Dublin',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'GRAI authorization pending; virtual demo mode active.',
  },
  {
    isoCode: 'DE',
    name: 'Germany',
    region: 'EUROPE',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Berlin',
    defaultLanguage: 'de',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'GGL compliance & GlüStV controls enforced in Demo Mode.',
  },
  {
    isoCode: 'ES',
    name: 'Spain',
    region: 'EUROPE',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Madrid',
    defaultLanguage: 'es',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'DGOJ licensing required before real-money wagering.',
  },
  {
    isoCode: 'FR',
    name: 'France',
    region: 'EUROPE',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Paris',
    defaultLanguage: 'fr',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'ANJ approval required before real-money wagering.',
  },
  {
    isoCode: 'IT',
    name: 'Italy',
    region: 'EUROPE',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Rome',
    defaultLanguage: 'it',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'ADM concession pending; demo wagering active.',
  },
  {
    isoCode: 'PT',
    name: 'Portugal',
    region: 'EUROPE',
    defaultCurrency: 'EUR',
    defaultTimezone: 'Europe/Lisbon',
    defaultLanguage: 'pt',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'SRIJ authorization pending; demo wagering active.',
  },
  // Africa
  {
    isoCode: 'NG',
    name: 'Nigeria',
    region: 'AFRICA',
    defaultCurrency: 'NGN',
    defaultTimezone: 'Africa/Lagos',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Nigerian state/federal gaming permits pending; demo mode only.',
  },
  {
    isoCode: 'GH',
    name: 'Ghana',
    region: 'AFRICA',
    defaultCurrency: 'GHS',
    defaultTimezone: 'Africa/Accra',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Gaming Commission of Ghana permit pending; demo mode active.',
  },
  {
    isoCode: 'KE',
    name: 'Kenya',
    region: 'AFRICA',
    defaultCurrency: 'KES',
    defaultTimezone: 'Africa/Nairobi',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'BCLB authorization pending; virtual demo mode active.',
  },
  {
    isoCode: 'ZA',
    name: 'South Africa',
    region: 'AFRICA',
    defaultCurrency: 'ZAR',
    defaultTimezone: 'Africa/Johannesburg',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Provincial gambling board licensing pending.',
  },
  // North America
  {
    isoCode: 'US',
    name: 'United States',
    region: 'NORTH_AMERICA',
    defaultCurrency: 'USD',
    defaultTimezone: 'America/New_York',
    defaultLanguage: 'en',
    minAge: 21,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'State-level sports wagering authorization & geolocation required.',
  },
  {
    isoCode: 'CA',
    name: 'Canada',
    region: 'NORTH_AMERICA',
    defaultCurrency: 'CAD',
    defaultTimezone: 'America/Toronto',
    defaultLanguage: 'en',
    minAge: 19,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Provincial registration (iGaming Ontario / provincial boards) pending.',
  },
  {
    isoCode: 'MX',
    name: 'Mexico',
    region: 'NORTH_AMERICA',
    defaultCurrency: 'USD',
    defaultTimezone: 'America/Mexico_City',
    defaultLanguage: 'es',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'SEGOB authorization pending; demo mode active.',
  },
  // South America
  {
    isoCode: 'BR',
    name: 'Brazil',
    region: 'SOUTH_AMERICA',
    defaultCurrency: 'BRL',
    defaultTimezone: 'America/Sao_Paulo',
    defaultLanguage: 'pt',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'SPA/MF federal licensing pending; demo mode active.',
  },
  {
    isoCode: 'AR',
    name: 'Argentina',
    region: 'SOUTH_AMERICA',
    defaultCurrency: 'USD',
    defaultTimezone: 'America/Argentina/Buenos_Aires',
    defaultLanguage: 'es',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Provincial gaming permits pending; demo mode active.',
  },
  {
    isoCode: 'CO',
    name: 'Colombia',
    region: 'SOUTH_AMERICA',
    defaultCurrency: 'USD',
    defaultTimezone: 'America/Bogota',
    defaultLanguage: 'es',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Coljuegos license pending; demo mode active.',
  },
  // Asia
  {
    isoCode: 'IN',
    name: 'India',
    region: 'ASIA',
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Subject to state gaming regulations; demo mode active.',
  },
  {
    isoCode: 'JP',
    name: 'Japan',
    region: 'ASIA',
    defaultCurrency: 'USD',
    defaultTimezone: 'Asia/Tokyo',
    defaultLanguage: 'ja',
    minAge: 20,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Demo sportsbook interface only; real-money wagering restricted.',
  },
  {
    isoCode: 'SG',
    name: 'Singapore',
    region: 'ASIA',
    defaultCurrency: 'USD',
    defaultTimezone: 'Asia/Singapore',
    defaultLanguage: 'en',
    minAge: 21,
    bettingStatus: 'RESTRICTED',
    realMoneyAllowed: false,
    regulatoryNote: 'Remote Gambling Act restriction; real-money & demo wagering blocked.',
  },
  {
    isoCode: 'PH',
    name: 'Philippines',
    region: 'ASIA',
    defaultCurrency: 'USD',
    defaultTimezone: 'Asia/Manila',
    defaultLanguage: 'en',
    minAge: 21,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'PAGCOR authorization pending; demo mode active.',
  },
  // Middle East
  {
    isoCode: 'AE',
    name: 'United Arab Emirates',
    region: 'MIDDLE_EAST',
    defaultCurrency: 'AED',
    defaultTimezone: 'Asia/Dubai',
    defaultLanguage: 'en',
    minAge: 21,
    bettingStatus: 'RESTRICTED',
    realMoneyAllowed: false,
    regulatoryNote: 'GCGRA regulatory framework applies; betting restricted in this region.',
  },
  {
    isoCode: 'SA',
    name: 'Saudi Arabia',
    region: 'MIDDLE_EAST',
    defaultCurrency: 'USD',
    defaultTimezone: 'Asia/Riyadh',
    defaultLanguage: 'ar',
    minAge: 18,
    bettingStatus: 'RESTRICTED',
    realMoneyAllowed: false,
    regulatoryNote: 'Jurisdiction restricted under applicable local laws.',
  },
  {
    isoCode: 'IL',
    name: 'Israel',
    region: 'MIDDLE_EAST',
    defaultCurrency: 'USD',
    defaultTimezone: 'Asia/Jerusalem',
    defaultLanguage: 'he',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Demo evaluation interface only; local licensing applies.',
  },
  // Oceania
  {
    isoCode: 'AU',
    name: 'Australia',
    region: 'OCEANIA',
    defaultCurrency: 'AUD',
    defaultTimezone: 'Australia/Sydney',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'Northern Territory / state wagering license required prior to live launch.',
  },
  {
    isoCode: 'NZ',
    name: 'New Zealand',
    region: 'OCEANIA',
    defaultCurrency: 'AUD',
    defaultTimezone: 'Pacific/Auckland',
    defaultLanguage: 'en',
    minAge: 18,
    bettingStatus: 'DEMO_ONLY',
    realMoneyAllowed: false,
    regulatoryNote: 'DIA regulatory authorization pending; demo mode active.',
  },
];

export interface SportCatalogDefinition {
  slug: string;
  name: string;
  icon: string;
  displayOrder: number;
  isEsports?: boolean;
}

export const INTERNATIONAL_SPORTS_CATALOG: SportCatalogDefinition[] = [
  { slug: 'football', name: 'Football / Soccer', icon: '⚽', displayOrder: 1 },
  { slug: 'basketball', name: 'Basketball', icon: '🏀', displayOrder: 2 },
  { slug: 'tennis', name: 'Tennis', icon: '🎾', displayOrder: 3 },
  { slug: 'american-football', name: 'American Football', icon: '🏈', displayOrder: 4 },
  { slug: 'ice-hockey', name: 'Ice Hockey', icon: '🏒', displayOrder: 5 },
  { slug: 'cricket', name: 'Cricket', icon: '🏏', displayOrder: 6 },
  { slug: 'boxing', name: 'Boxing', icon: '🥊', displayOrder: 7 },
  { slug: 'mma', name: 'MMA / UFC', icon: '🥋', displayOrder: 8 },
  { slug: 'rugby', name: 'Rugby', icon: '🏉', displayOrder: 9 },
  { slug: 'golf', name: 'Golf', icon: '⛳', displayOrder: 10 },
  { slug: 'formula-1', name: 'Formula 1', icon: '🏁', displayOrder: 11 },
  { slug: 'horse-racing', name: 'Horse Racing', icon: '🏇', displayOrder: 12 },
  { slug: 'table-tennis', name: 'Table Tennis', icon: '🏓', displayOrder: 13 },
  { slug: 'badminton', name: 'Badminton', icon: '🏸', displayOrder: 14 },
  { slug: 'volleyball', name: 'Volleyball', icon: '🏐', displayOrder: 15 },
  { slug: 'handball', name: 'Handball', icon: '🤾', displayOrder: 16 },
  { slug: 'darts', name: 'Darts', icon: '🎯', displayOrder: 17 },
  { slug: 'snooker', name: 'Snooker', icon: '🎱', displayOrder: 18 },
  { slug: 'baseball', name: 'Baseball', icon: '⚾', displayOrder: 19 },
  { slug: 'futsal', name: 'Futsal', icon: '⚽', displayOrder: 20 },
  { slug: 'esports', name: 'Esports', icon: '🎮', displayOrder: 21, isEsports: true },
  { slug: 'motorsport', name: 'Motorsports', icon: '🏎️', displayOrder: 22 },
  { slug: 'cycling', name: 'Cycling', icon: '🚴', displayOrder: 23 },
  { slug: 'athletics', name: 'Athletics', icon: '🏃', displayOrder: 24 },
  { slug: 'swimming', name: 'Swimming', icon: '🏊', displayOrder: 25 },
  { slug: 'netball', name: 'Netball', icon: '🏐', displayOrder: 26 },
  { slug: 'field-hockey', name: 'Field Hockey', icon: '🏑', displayOrder: 27 },
  { slug: 'water-polo', name: 'Water Polo', icon: '🤽', displayOrder: 28 },
  { slug: 'lacrosse', name: 'Lacrosse', icon: '🥍', displayOrder: 29 },
  { slug: 'squash', name: 'Squash', icon: '🎾', displayOrder: 30 },
  { slug: 'pickleball', name: 'Pickleball', icon: '🏓', displayOrder: 31 },
  { slug: 'aussie-rules', name: 'Australian Rules', icon: '🏉', displayOrder: 32 },
  { slug: 'greyhound-racing', name: 'Greyhound Racing', icon: '🐕', displayOrder: 33 },
];

export interface EsportsCompetitionDefinition {
  slug: string;
  title: string;
  shortName: string;
  region: WorldRegion | 'GLOBAL';
}

export const ESPORTS_COMPETITIONS_CATALOG: EsportsCompetitionDefinition[] = [
  { slug: 'esports-cs2', title: 'Counter-Strike 2', shortName: 'CS2', region: 'GLOBAL' },
  { slug: 'esports-dota2', title: 'Dota 2', shortName: 'Dota 2', region: 'GLOBAL' },
  { slug: 'esports-lol', title: 'League of Legends', shortName: 'LoL', region: 'GLOBAL' },
  { slug: 'esports-valorant', title: 'Valorant', shortName: 'VCT', region: 'GLOBAL' },
  { slug: 'esports-ow2', title: 'Overwatch 2', shortName: 'OW2', region: 'GLOBAL' },
  { slug: 'esports-rocket-league', title: 'Rocket League', shortName: 'RLCS', region: 'GLOBAL' },
  { slug: 'esports-cod', title: 'Call of Duty', shortName: 'CDL', region: 'NORTH_AMERICA' },
  { slug: 'esports-r6', title: 'Rainbow Six Siege', shortName: 'R6', region: 'GLOBAL' },
  { slug: 'esports-sc2', title: 'StarCraft II', shortName: 'SC2', region: 'GLOBAL' },
  { slug: 'esports-kog', title: 'King of Glory', shortName: 'KPL', region: 'ASIA' },
  { slug: 'esports-ea-fc', title: 'EA Sports FC', shortName: 'EA FC', region: 'GLOBAL' },
  { slug: 'esports-nba-2k', title: 'NBA 2K', shortName: 'NBA 2K', region: 'NORTH_AMERICA' },
];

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

export type MarketCategory =
  | 'MAIN'
  | 'HANDICAP'
  | 'TOTALS'
  | 'HALF_TIME'
  | 'CORNERS'
  | 'CARDS'
  | 'PLAYERS'
  | 'OUTRIGHTS'
  | 'SPECIALS';

export const MARKET_CATEGORIES: Array<{ code: MarketCategory; label: string; displayOrder: number }> = [
  { code: 'MAIN', label: 'Main Markets', displayOrder: 1 },
  { code: 'TOTALS', label: 'Totals', displayOrder: 2 },
  { code: 'HANDICAP', label: 'Handicap', displayOrder: 3 },
  { code: 'HALF_TIME', label: 'Half-Time & Periods', displayOrder: 4 },
  { code: 'CORNERS', label: 'Corners', displayOrder: 5 },
  { code: 'CARDS', label: 'Cards', displayOrder: 6 },
  { code: 'PLAYERS', label: 'Players', displayOrder: 7 },
  { code: 'OUTRIGHTS', label: 'Outrights & Futures', displayOrder: 8 },
  { code: 'SPECIALS', label: 'Specials', displayOrder: 9 },
];

export interface MarketTemplateDefinition {
  marketType: string;
  label: string;
  category: MarketCategory;
  sportSlugs: string[];
  isEnabled: boolean;
  allowPreMatch: boolean;
  allowLive: boolean;
  allowBetBuilder: boolean;
  allowCashOut: boolean;
  displayOrder: number;
}

export enum MarketType {
  MATCH_WINNER_1X2 = '1X2',
  OVER_UNDER = 'OVER_UNDER',
  BTTS = 'BTTS',
  DOUBLE_CHANCE = 'DOUBLE_CHANCE',
  CORRECT_SCORE = 'CORRECT_SCORE',
  HALF_TIME_RESULT = 'HALF_TIME_RESULT',
  HT_RESULT = 'HT_RESULT',
  HT_FT = 'HT_FT',
  QUARTER_RESULT = 'QUARTER_RESULT',
  SET_WINNER = 'SET_WINNER',
  TOTAL_GAMES = 'TOTAL_GAMES',
  DRAW_NO_BET = 'DRAW_NO_BET',
  ASIAN_HANDICAP = 'ASIAN_HANDICAP',
  EUROPEAN_HANDICAP = 'EUROPEAN_HANDICAP',
  HANDICAP = 'HANDICAP',
  POINT_SPREAD = 'POINT_SPREAD',
  RUN_LINE = 'RUN_LINE',
  PUCK_LINE = 'PUCK_LINE',
  TOTAL_CORNERS = 'TOTAL_CORNERS',
  CORNER_HANDICAP = 'CORNER_HANDICAP',
  TOTAL_CARDS = 'TOTAL_CARDS',
  CARD_HANDICAP = 'CARD_HANDICAP',
  TEAM_TOTALS = 'TEAM_TOTALS',
  MONEYLINE = 'MONEYLINE',
  TO_QUALIFY = 'TO_QUALIFY',
  WINNING_MARGIN = 'WINNING_MARGIN',
  ODD_EVEN = 'ODD_EVEN',
  BTTS_AND_TOTAL = 'BTTS_AND_TOTAL',
  GOALS_BOTH_HALVES = 'GOALS_BOTH_HALVES',
  HIGHEST_SCORING_HALF = 'HIGHEST_SCORING_HALF',
  CLEAN_SHEET = 'CLEAN_SHEET',
  WIN_TO_NIL = 'WIN_TO_NIL',
  FIRST_HALF_HANDICAP = 'FIRST_HALF_HANDICAP',
  SECOND_HALF_HANDICAP = 'SECOND_HALF_HANDICAP',
  FIRST_HALF_TOTALS = 'FIRST_HALF_TOTALS',
  SECOND_HALF_TOTALS = 'SECOND_HALF_TOTALS',
  GOALSCORER_ANYTIME = 'GOALSCORER_ANYTIME',
  GOALSCORER_FIRST = 'GOALSCORER_FIRST',
  GOALSCORER_LAST = 'GOALSCORER_LAST',
  SHOTS_ON_TARGET = 'SHOTS_ON_TARGET',
  FIRST_TEAM_TO_SCORE = 'FIRST_TEAM_TO_SCORE',
  LAST_TEAM_TO_SCORE = 'LAST_TEAM_TO_SCORE',
  PLAYER_PROPS = 'PLAYER_PROPS',
  FIGHT_METHOD_OF_VICTORY = 'FIGHT_METHOD_OF_VICTORY',
  TOTAL_ROUNDS = 'TOTAL_ROUNDS',
  GOES_THE_DISTANCE = 'GOES_THE_DISTANCE',
  MAP_WINNER = 'MAP_WINNER',
  MAP_HANDICAP = 'MAP_HANDICAP',
  TOTAL_MAPS = 'TOTAL_MAPS',
  FIRST_BLOOD = 'FIRST_BLOOD',
  RACE_WINNER = 'RACE_WINNER',
  PODIUM_FINISH = 'PODIUM_FINISH',
  EACH_WAY_WIN = 'EACH_WAY_WIN',
  TOP_FINISH = 'TOP_FINISH',
  OVERTIME = 'OVERTIME',
  PERIOD_WINNER = 'PERIOD_WINNER',
  PERIOD_TOTALS = 'PERIOD_TOTALS',
  FIRST_FIVE_INNINGS = 'FIRST_FIVE_INNINGS',
  TIE_BREAK = 'TIE_BREAK',
  INNINGS_WINNER = 'INNINGS_WINNER',
  TOP_BATSMAN = 'TOP_BATSMAN',
  OUTRIGHT_WINNER = 'OUTRIGHT_WINNER',
  SPECIALS = 'SPECIALS',
}

export const DEFAULT_MARKET_TEMPLATES: MarketTemplateDefinition[] = [
  { marketType: '1X2', label: 'Match Result (1X2)', category: 'MAIN', sportSlugs: ['football', 'rugby', 'handball', 'ice-hockey', 'futsal'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 1 },
  { marketType: 'MONEYLINE', label: 'Match Winner', category: 'MAIN', sportSlugs: ['basketball', 'tennis', 'baseball', 'american-football', 'cricket', 'volleyball', 'boxing', 'mma', 'badminton', 'table-tennis', 'esports', 'darts', 'snooker', 'golf'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 2 },
  { marketType: 'DOUBLE_CHANCE', label: 'Double Chance', category: 'MAIN', sportSlugs: ['football', 'futsal'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: false, allowCashOut: true, displayOrder: 3 },
  { marketType: 'DRAW_NO_BET', label: 'Draw No Bet', category: 'MAIN', sportSlugs: ['football', 'rugby', 'handball'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: false, allowCashOut: true, displayOrder: 4 },
  { marketType: 'BTTS', label: 'Both Teams to Score', category: 'MAIN', sportSlugs: ['football', 'futsal'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 5 },
  { marketType: 'TO_QUALIFY', label: 'To Qualify / Lift Trophy', category: 'MAIN', sportSlugs: ['football', 'basketball', 'tennis', 'rugby'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: false, allowCashOut: true, displayOrder: 6 },
  { marketType: 'WIN_TO_NIL', label: 'Win Without Conceding (Win to Nil)', category: 'MAIN', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 7 },
  { marketType: 'OVER_UNDER', label: 'Over / Under Totals', category: 'TOTALS', sportSlugs: ['football', 'basketball', 'american-football', 'baseball', 'ice-hockey', 'tennis', 'rugby', 'volleyball', 'handball', 'esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 10 },
  { marketType: 'TEAM_TOTALS', label: 'Team Totals', category: 'TOTALS', sportSlugs: ['football', 'basketball', 'american-football', 'ice-hockey', 'baseball'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 11 },
  { marketType: 'TOTAL_GAMES', label: 'Total Games / Sets / Frames', category: 'TOTALS', sportSlugs: ['tennis', 'badminton', 'table-tennis', 'volleyball', 'snooker', 'darts'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 12 },
  { marketType: 'FIRST_HALF_TOTALS', label: '1st Half Total Goals / Points', category: 'TOTALS', sportSlugs: ['football', 'basketball', 'rugby', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 13 },
  { marketType: 'SECOND_HALF_TOTALS', label: '2nd Half Total Goals / Points', category: 'TOTALS', sportSlugs: ['football', 'basketball', 'rugby', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 14 },
  { marketType: 'ODD_EVEN', label: 'Odd / Even Goals or Points', category: 'TOTALS', sportSlugs: ['football', 'basketball', 'tennis', 'volleyball'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 15 },
  { marketType: 'TOTAL_ROUNDS', label: 'Total Rounds (Fight)', category: 'TOTALS', sportSlugs: ['boxing', 'mma'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 16 },
  { marketType: 'TOTAL_MAPS', label: 'Total Maps', category: 'TOTALS', sportSlugs: ['esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 17 },
  { marketType: 'ASIAN_HANDICAP', label: 'Asian Handicap', category: 'HANDICAP', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 20 },
  { marketType: 'EUROPEAN_HANDICAP', label: '3-Way European Handicap', category: 'HANDICAP', sportSlugs: ['football', 'rugby'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 21 },
  { marketType: 'HANDICAP', label: 'Handicap / Point Spread', category: 'HANDICAP', sportSlugs: ['football', 'basketball', 'american-football', 'rugby', 'tennis', 'volleyball', 'darts', 'snooker'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 22 },
  { marketType: 'POINT_SPREAD', label: 'Point Spread', category: 'HANDICAP', sportSlugs: ['basketball', 'american-football', 'rugby'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 23 },
  { marketType: 'RUN_LINE', label: 'Run Line', category: 'HANDICAP', sportSlugs: ['baseball'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 24 },
  { marketType: 'PUCK_LINE', label: 'Puck Line', category: 'HANDICAP', sportSlugs: ['ice-hockey'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 25 },
  { marketType: 'MAP_HANDICAP', label: 'Map / Round Handicap', category: 'HANDICAP', sportSlugs: ['esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 26 },
  { marketType: 'FIRST_HALF_HANDICAP', label: '1st Half Handicap', category: 'HANDICAP', sportSlugs: ['football', 'basketball', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 27 },
  { marketType: 'SECOND_HALF_HANDICAP', label: '2nd Half Handicap', category: 'HANDICAP', sportSlugs: ['football', 'basketball', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 28 },
  { marketType: 'HALF_TIME_RESULT', label: 'Half-Time Result', category: 'HALF_TIME', sportSlugs: ['football', 'basketball', 'rugby'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 30 },
  { marketType: 'HT_RESULT', label: '1st Half Result', category: 'HALF_TIME', sportSlugs: ['football', 'basketball', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 31 },
  { marketType: 'HT_FT', label: 'Half-Time / Full-Time', category: 'HALF_TIME', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 32 },
  { marketType: 'QUARTER_RESULT', label: 'Quarter Winner', category: 'HALF_TIME', sportSlugs: ['basketball', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 33 },
  { marketType: 'PERIOD_WINNER', label: 'Period / Map Winner', category: 'HALF_TIME', sportSlugs: ['ice-hockey', 'esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 34 },
  { marketType: 'PERIOD_TOTALS', label: 'Period / Quarter Totals', category: 'HALF_TIME', sportSlugs: ['basketball', 'ice-hockey', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 35 },
  { marketType: 'SET_WINNER', label: 'Set / Leg / Frame Winner', category: 'HALF_TIME', sportSlugs: ['tennis', 'volleyball', 'badminton', 'table-tennis', 'darts', 'snooker'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 36 },
  { marketType: 'FIRST_FIVE_INNINGS', label: 'First 5 Innings Result', category: 'HALF_TIME', sportSlugs: ['baseball'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 37 },
  { marketType: 'INNINGS_WINNER', label: 'Innings Winner / Totals', category: 'HALF_TIME', sportSlugs: ['cricket'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: false, allowCashOut: false, displayOrder: 38 },
  { marketType: 'MAP_WINNER', label: 'Map Winner', category: 'HALF_TIME', sportSlugs: ['esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 39 },
  { marketType: 'TOTAL_CORNERS', label: 'Total Corners', category: 'CORNERS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 40 },
  { marketType: 'CORNER_HANDICAP', label: 'Corner Handicap', category: 'CORNERS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 41 },
  { marketType: 'TOTAL_CARDS', label: 'Total Cards / Bookings', category: 'CARDS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: true, displayOrder: 50 },
  { marketType: 'CARD_HANDICAP', label: 'Card Handicap', category: 'CARDS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 51 },
  { marketType: 'PLAYER_PROPS', label: 'Player Markets & Stats', category: 'PLAYERS', sportSlugs: ['football', 'basketball', 'american-football', 'baseball', 'ice-hockey', 'tennis', 'cricket', 'esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 60 },
  { marketType: 'GOALSCORER_ANYTIME', label: 'Anytime Goalscorer / Try Scorer', category: 'PLAYERS', sportSlugs: ['football', 'rugby', 'ice-hockey'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 61 },
  { marketType: 'GOALSCORER_FIRST', label: 'First Goalscorer', category: 'PLAYERS', sportSlugs: ['football', 'rugby', 'ice-hockey'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: true, allowCashOut: false, displayOrder: 62 },
  { marketType: 'GOALSCORER_LAST', label: 'Last Goalscorer', category: 'PLAYERS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: true, allowCashOut: false, displayOrder: 63 },
  { marketType: 'TOP_BATSMAN', label: 'Top Batsman / Bowler', category: 'PLAYERS', sportSlugs: ['cricket'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 64 },
  { marketType: 'OUTRIGHT_WINNER', label: 'Tournament / Championship Outright', category: 'OUTRIGHTS', sportSlugs: ['football', 'basketball', 'tennis', 'golf', 'formula-1', 'motorsport', 'snooker', 'darts', 'esports', 'mma', 'boxing', 'cycling', 'cricket'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: true, displayOrder: 70 },
  { marketType: 'RACE_WINNER', label: 'Race Winner (Win / Place)', category: 'OUTRIGHTS', sportSlugs: ['horse-racing', 'greyhound-racing', 'formula-1', 'motorsport', 'cycling'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 71 },
  { marketType: 'EACH_WAY_WIN', label: 'Each-Way Race Market', category: 'OUTRIGHTS', sportSlugs: ['horse-racing', 'greyhound-racing', 'golf'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 72 },
  { marketType: 'PODIUM_FINISH', label: 'Podium / Top Finish (Top 3 / Top 5 / Top 10)', category: 'OUTRIGHTS', sportSlugs: ['formula-1', 'motorsport', 'golf', 'horse-racing', 'cycling'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 73 },
  { marketType: 'TOP_FINISH', label: 'Make Cut / Top Placement', category: 'OUTRIGHTS', sportSlugs: ['golf', 'athletics', 'swimming'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 74 },
  { marketType: 'CORRECT_SCORE', label: 'Correct Score', category: 'SPECIALS', sportSlugs: ['football', 'tennis', 'volleyball', 'snooker', 'darts', 'esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: false, allowCashOut: true, displayOrder: 80 },
  { marketType: 'WINNING_MARGIN', label: 'Winning Margin', category: 'SPECIALS', sportSlugs: ['football', 'basketball', 'rugby', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 81 },
  { marketType: 'BTTS_AND_TOTAL', label: 'Result / BTTS & Over/Under', category: 'SPECIALS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: false, allowCashOut: false, displayOrder: 82 },
  { marketType: 'GOALS_BOTH_HALVES', label: 'Goals in Both Halves', category: 'SPECIALS', sportSlugs: ['football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 83 },
  { marketType: 'HIGHEST_SCORING_HALF', label: 'Highest Scoring Half', category: 'SPECIALS', sportSlugs: ['football', 'basketball', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: true, allowCashOut: false, displayOrder: 84 },
  { marketType: 'CLEAN_SHEET', label: 'Clean Sheet', category: 'SPECIALS', sportSlugs: ['football', 'ice-hockey'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 85 },
  { marketType: 'FIRST_TEAM_TO_SCORE', label: 'First Team to Score', category: 'SPECIALS', sportSlugs: ['football', 'ice-hockey', 'rugby', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 86 },
  { marketType: 'LAST_TEAM_TO_SCORE', label: 'Last Team to Score', category: 'SPECIALS', sportSlugs: ['football', 'ice-hockey'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 87 },
  { marketType: 'SHOTS_ON_TARGET', label: 'Team Shots / Shots on Target', category: 'SPECIALS', sportSlugs: ['football', 'ice-hockey'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 88 },
  { marketType: 'FIGHT_METHOD_OF_VICTORY', label: 'Method of Victory (KO/TKO/Sub/Dec)', category: 'SPECIALS', sportSlugs: ['boxing', 'mma'], isEnabled: true, allowPreMatch: true, allowLive: false, allowBetBuilder: true, allowCashOut: false, displayOrder: 89 },
  { marketType: 'GOES_THE_DISTANCE', label: 'Fight Goes the Distance', category: 'SPECIALS', sportSlugs: ['boxing', 'mma'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 90 },
  { marketType: 'FIRST_BLOOD', label: 'First Blood / Tower / Dragon / Roshan', category: 'SPECIALS', sportSlugs: ['esports'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 91 },
  { marketType: 'OVERTIME', label: 'Will Match Go to Overtime?', category: 'SPECIALS', sportSlugs: ['basketball', 'ice-hockey', 'american-football'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 92 },
  { marketType: 'TIE_BREAK', label: 'Tie-Break in Match', category: 'SPECIALS', sportSlugs: ['tennis'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: true, allowCashOut: false, displayOrder: 93 },
  { marketType: 'SPECIALS', label: 'Match Specials & Props', category: 'SPECIALS', sportSlugs: ['football', 'basketball', 'american-football', 'cricket', 'boxing', 'mma', 'esports', 'darts', 'snooker'], isEnabled: true, allowPreMatch: true, allowLive: true, allowBetBuilder: false, allowCashOut: false, displayOrder: 94 },
];

const MARKET_CATEGORY_MAP = new Map<string, MarketCategory>(
  DEFAULT_MARKET_TEMPLATES.map((t) => [t.marketType, t.category]),
);

export function getMarketCategory(marketType: string): MarketCategory {
  return MARKET_CATEGORY_MAP.get(marketType) ?? 'SPECIALS';
}

const KNOWN_PROVIDER_MARKET_MAP: Record<string, { marketType: string; category: MarketCategory; label: string }> = {
  h2h: { marketType: 'MONEYLINE', category: 'MAIN', label: 'Match Winner' },
  h2h_3_way: { marketType: '1X2', category: 'MAIN', label: 'Match Result (1X2)' },
  match_winner: { marketType: '1X2', category: 'MAIN', label: 'Match Result (1X2)' },
  double_chance: { marketType: 'DOUBLE_CHANCE', category: 'MAIN', label: 'Double Chance' },
  draw_no_bet: { marketType: 'DRAW_NO_BET', category: 'MAIN', label: 'Draw No Bet' },
  btts: { marketType: 'BTTS', category: 'MAIN', label: 'Both Teams to Score' },
  both_teams_to_score: { marketType: 'BTTS', category: 'MAIN', label: 'Both Teams to Score' },
  totals: { marketType: 'OVER_UNDER', category: 'TOTALS', label: 'Over / Under Totals' },
  alternate_totals: { marketType: 'OVER_UNDER', category: 'TOTALS', label: 'Alternative Totals' },
  team_totals: { marketType: 'TEAM_TOTALS', category: 'TOTALS', label: 'Team Totals' },
  alternate_team_totals: { marketType: 'TEAM_TOTALS', category: 'TOTALS', label: 'Alternative Team Totals' },
  spreads: { marketType: 'HANDICAP', category: 'HANDICAP', label: 'Handicap / Point Spread' },
  alternate_spreads: { marketType: 'HANDICAP', category: 'HANDICAP', label: 'Alternative Handicap / Spread' },
  asian_handicap: { marketType: 'ASIAN_HANDICAP', category: 'HANDICAP', label: 'Asian Handicap' },
  h2h_h1: { marketType: 'HT_RESULT', category: 'HALF_TIME', label: '1st Half Result' },
  h2h_h2: { marketType: 'HALF_TIME_RESULT', category: 'HALF_TIME', label: '2nd Half Result' },
  h2h_q1: { marketType: 'QUARTER_RESULT', category: 'HALF_TIME', label: '1st Quarter Winner' },
  h2h_p1: { marketType: 'PERIOD_WINNER', category: 'HALF_TIME', label: '1st Period Winner' },
  totals_h1: { marketType: 'FIRST_HALF_TOTALS', category: 'TOTALS', label: '1st Half Totals' },
  spreads_h1: { marketType: 'FIRST_HALF_HANDICAP', category: 'HANDICAP', label: '1st Half Handicap' },
  outrights: { marketType: 'OUTRIGHT_WINNER', category: 'OUTRIGHTS', label: 'Tournament / Championship Outright' },
  exact_score: { marketType: 'CORRECT_SCORE', category: 'SPECIALS', label: 'Correct Score' },
  correct_score: { marketType: 'CORRECT_SCORE', category: 'SPECIALS', label: 'Correct Score' },
  ht_ft: { marketType: 'HT_FT', category: 'HALF_TIME', label: 'Half-Time / Full-Time' },
  halftime_fulltime: { marketType: 'HT_FT', category: 'HALF_TIME', label: 'Half-Time / Full-Time' },
};

export function resolveDynamicMarketMetadata(
  rawKey: string,
  rawName: string,
  sportSlug: string,
): { marketType: string; category: MarketCategory; label: string; isKnown: boolean } {
  const key = (rawKey || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
  const nameLower = (rawName || key).toLowerCase();

  if (key === 'h2h') {
    const isThreeWaySport = sportSlug === 'football' || sportSlug === 'futsal';
    return isThreeWaySport
      ? { marketType: '1X2', category: 'MAIN', label: 'Match Result (1X2)', isKnown: true }
      : { marketType: 'MONEYLINE', category: 'MAIN', label: 'Match Winner', isKnown: true };
  }
  if (key === 'spreads' || key === 'alternate_spreads') {
    if (sportSlug === 'baseball') {
      return { marketType: 'RUN_LINE', category: 'HANDICAP', label: 'Run Line', isKnown: true };
    }
    if (sportSlug === 'ice-hockey') {
      return { marketType: 'PUCK_LINE', category: 'HANDICAP', label: 'Puck Line', isKnown: true };
    }
    if (sportSlug === 'basketball' || sportSlug === 'american-football') {
      return { marketType: 'POINT_SPREAD', category: 'HANDICAP', label: 'Point Spread', isKnown: true };
    }
    return { marketType: 'ASIAN_HANDICAP', category: 'HANDICAP', label: 'Asian Handicap', isKnown: true };
  }

  const exact = KNOWN_PROVIDER_MARKET_MAP[key];
  if (exact) {
    return { ...exact, isKnown: true };
  }

  let category: MarketCategory = 'SPECIALS';
  if (/corner/.test(nameLower) || /corner/.test(key)) {
    category = 'CORNERS';
  } else if (/card|booking|yellow|red_card/.test(nameLower) || /card|booking/.test(key)) {
    category = 'CARDS';
  } else if (
    /player_|scorer|batsman|bowler|pitcher|rebound|assist|yard|touchdown|ace|strikeout|kills|shots_on_goal/.test(
      `${key} ${nameLower}`,
    )
  ) {
    category = 'PLAYERS';
  } else if (/handicap|spread|run_line|puck_line/.test(`${key} ${nameLower}`)) {
    category = 'HANDICAP';
  } else if (/total|over\/under|over_under|goals_over|points_over|odd_even/.test(`${key} ${nameLower}`)) {
    category = 'TOTALS';
  } else if (/half|1h|2h|quarter|period|inning|set_winner|ht\/ft/.test(`${key} ${nameLower}`)) {
    category = 'HALF_TIME';
  } else if (/outright|future|winner_tournament|top_5|top_10|podium|each_way/.test(`${key} ${nameLower}`)) {
    category = 'OUTRIGHTS';
  } else if (/1x2|moneyline|double_chance|draw_no_bet|btts|qualify/.test(`${key} ${nameLower}`)) {
    category = 'MAIN';
  }

  const cleanLabel = (rawName || key.replace(/_/g, ' '))
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  const dynamicType = `PROVIDER_${(key || 'CUSTOM').toUpperCase().slice(0, 48)}`;
  return {
    marketType: dynamicType,
    category,
    label: cleanLabel || dynamicType,
    isKnown: false,
  };
}

export enum BetType {
  SINGLE = 'SINGLE',
  MULTIPLE = 'MULTIPLE',
  ACCUMULATOR = 'ACCUMULATOR',
  SYSTEM = 'SYSTEM',
  BET_BUILDER = 'BET_BUILDER',
}

export enum BetStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  WON = 'WON',
  LOST = 'LOST',
  VOID = 'VOID',
  CASHED_OUT = 'CASHED_OUT',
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
  BET_CASHOUT = 'BET_CASHOUT',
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

// ==============================================================================
// Casino & International Payment Method Catalogs
// ==============================================================================

export interface CasinoCategoryDefinition {
  code: string;
  label: string;
  displayOrder: number;
}

export const CASINO_CATEGORIES: CasinoCategoryDefinition[] = [
  { code: 'POPULAR', label: 'Popular Games', displayOrder: 1 },
  { code: 'ORIGINALS', label: 'ICZPLAY Originals', displayOrder: 2 },
  { code: 'NEW_RELEASES', label: 'New Releases', displayOrder: 3 },
  { code: 'SLOTS', label: 'Slots', displayOrder: 4 },
  { code: 'LIVE_CASINO', label: 'Live Casino', displayOrder: 5 },
  { code: 'BLACKJACK', label: 'Blackjack', displayOrder: 6 },
  { code: 'ROULETTE', label: 'Roulette', displayOrder: 7 },
  { code: 'BACCARAT', label: 'Baccarat', displayOrder: 8 },
  { code: 'POKER', label: 'Poker', displayOrder: 9 },
  { code: 'CRASH', label: 'Crash Games', displayOrder: 10 },
  { code: 'INSTANT', label: 'Instant Games', displayOrder: 11 },
  { code: 'GAME_SHOWS', label: 'Game Shows', displayOrder: 12 },
  { code: 'JACKPOT', label: 'Jackpot Games', displayOrder: 13 },
  { code: 'TABLE_GAMES', label: 'Table Games', displayOrder: 14 },
  { code: 'SPECIALTY', label: 'Specialty Games', displayOrder: 15 },
];

export interface CasinoOriginalSpec {
  slug: string;
  name: string;
  category: string;
  rtpBps: number;
  volatility: 'LOW' | 'MEDIUM' | 'HIGH';
  provablyFairAlgorithm: 'HMAC-SHA256';
  description: string;
}

export const CASINO_ORIGINALS_SPEC: CasinoOriginalSpec[] = [
  { slug: 'icz-crash', name: 'ICZ Crash', category: 'CRASH', rtpBps: 9900, volatility: 'HIGH', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Verifiable multiplier curve requiring certified RNG provider activation.' },
  { slug: 'icz-dice', name: 'ICZ Dice', category: 'INSTANT', rtpBps: 9900, volatility: 'LOW', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Provably fair 0.00–99.99 HMAC-SHA256 target roll game.' },
  { slug: 'icz-limbo', name: 'ICZ Limbo', category: 'INSTANT', rtpBps: 9900, volatility: 'HIGH', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Target multiplier game with cryptographic client/server seed proof.' },
  { slug: 'icz-mines', name: 'ICZ Mines', category: 'INSTANT', rtpBps: 9900, volatility: 'MEDIUM', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Configurable 5x5 grid mines game verified by Fisher-Yates seed hash.' },
  { slug: 'icz-plinko', name: 'ICZ Plinko', category: 'INSTANT', rtpBps: 9900, volatility: 'MEDIUM', provablyFairAlgorithm: 'HMAC-SHA256', description: '8–16 row deterministic pin drop game with provable fairness.' },
  { slug: 'icz-keno', name: 'ICZ Keno', category: 'SPECIALTY', rtpBps: 9900, volatility: 'MEDIUM', provablyFairAlgorithm: 'HMAC-SHA256', description: '10-of-40 verifiable draw numbers game.' },
  { slug: 'icz-wheel', name: 'ICZ Wheel', category: 'GAME_SHOWS', rtpBps: 9900, volatility: 'MEDIUM', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Multi-segment multiplier wheel backed by HMAC seed verification.' },
  { slug: 'icz-hilo', name: 'ICZ Hi-Lo', category: 'TABLE_GAMES', rtpBps: 9900, volatility: 'LOW', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Predict next deck card rank with cryptographic deck shuffle hash.' },
  { slug: 'icz-baccarat', name: 'ICZ Baccarat', category: 'BACCARAT', rtpBps: 9894, volatility: 'LOW', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Player / Banker / Tie deterministic multi-deck shoe.' },
  { slug: 'icz-blackjack', name: 'ICZ Blackjack', category: 'BLACKJACK', rtpBps: 9950, volatility: 'LOW', provablyFairAlgorithm: 'HMAC-SHA256', description: 'Classic 3:2 Blackjack with provably fair deck seed.' },
];

export interface InternationalPaymentMethodSpec {
  code: string;
  name: string;
  category: 'BANK_TRANSFER' | 'CARD' | 'MOBILE_MONEY' | 'LOCAL_PROVIDER' | 'CRYPTO';
  providerCode: string;
  allowedCountries: string[] | '*';
  blockedCountries: string[];
  currencies: string[];
  feeBps: number;
  minAmountMinor: number;
  maxAmountMinor: number;
  requiresCryptoLicense: boolean;
  isDemoSupported: boolean;
}

export const INTERNATIONAL_PAYMENT_METHODS: InternationalPaymentMethodSpec[] = [
  {
    code: 'DEMO_INSTANT',
    name: 'ICZPLAY Virtual Demo Settlement',
    category: 'LOCAL_PROVIDER',
    providerCode: 'DEMO_GATEWAY',
    allowedCountries: '*',
    blockedCountries: ['SG', 'AE', 'SA'],
    currencies: ['USD', 'EUR', 'GBP', 'NGN', 'GHS', 'KES', 'ZAR', 'CAD', 'AUD', 'BRL', 'AED', 'INR'],
    feeBps: 0,
    minAmountMinor: 100,
    maxAmountMinor: 50000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'SEPA_INSTANT',
    name: 'SEPA Instant Bank Transfer',
    category: 'BANK_TRANSFER',
    providerCode: 'BANK_CLEARING',
    allowedCountries: ['IE', 'DE', 'ES', 'FR', 'IT', 'PT'],
    blockedCountries: [],
    currencies: ['EUR'],
    feeBps: 0,
    minAmountMinor: 1000,
    maxAmountMinor: 10000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'UK_FASTER_PAYMENTS',
    name: 'UK Faster Payments / Open Banking',
    category: 'BANK_TRANSFER',
    providerCode: 'BANK_CLEARING',
    allowedCountries: ['GB'],
    blockedCountries: [],
    currencies: ['GBP'],
    feeBps: 0,
    minAmountMinor: 500,
    maxAmountMinor: 10000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'INTL_DEBIT_CARD',
    name: 'Visa / Mastercard Debit Card',
    category: 'CARD',
    providerCode: 'CARD_GATEWAY',
    allowedCountries: '*',
    blockedCountries: ['SG', 'AE', 'SA'],
    currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'ZAR', 'NGN', 'GHS', 'KES'],
    feeBps: 0,
    minAmountMinor: 500,
    maxAmountMinor: 2500000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'AFRICA_MOBILE_MONEY',
    name: 'Mobile Money (M-Pesa / MTN MoMo / Airtel)',
    category: 'MOBILE_MONEY',
    providerCode: 'FLUTTERWAVE_SANDBOX',
    allowedCountries: ['KE', 'GH', 'NG', 'ZA'],
    blockedCountries: [],
    currencies: ['KES', 'GHS', 'NGN', 'ZAR'],
    feeBps: 0,
    minAmountMinor: 500,
    maxAmountMinor: 5000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'NIGERIA_BANK_PAYSTACK',
    name: 'Bank Transfer / NIP (Paystack Sandbox)',
    category: 'LOCAL_PROVIDER',
    providerCode: 'PAYSTACK_SANDBOX',
    allowedCountries: ['NG'],
    blockedCountries: [],
    currencies: ['NGN'],
    feeBps: 0,
    minAmountMinor: 50000,
    maxAmountMinor: 200000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'BRAZIL_PIX',
    name: 'PIX Instant Transfer',
    category: 'LOCAL_PROVIDER',
    providerCode: 'PIX_GATEWAY',
    allowedCountries: ['BR'],
    blockedCountries: [],
    currencies: ['BRL', 'USD'],
    feeBps: 0,
    minAmountMinor: 1000,
    maxAmountMinor: 10000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'INDIA_UPI',
    name: 'UPI Instant Payment',
    category: 'LOCAL_PROVIDER',
    providerCode: 'UPI_GATEWAY',
    allowedCountries: ['IN'],
    blockedCountries: [],
    currencies: ['INR'],
    feeBps: 0,
    minAmountMinor: 20000,
    maxAmountMinor: 20000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'CANADA_INTERAC',
    name: 'Interac e-Transfer',
    category: 'LOCAL_PROVIDER',
    providerCode: 'INTERAC_GATEWAY',
    allowedCountries: ['CA'],
    blockedCountries: [],
    currencies: ['CAD'],
    feeBps: 0,
    minAmountMinor: 1000,
    maxAmountMinor: 5000000,
    requiresCryptoLicense: false,
    isDemoSupported: true,
  },
  {
    code: 'CRYPTO_USDT_USDC',
    name: 'Stablecoin Settlement (USDT / USDC)',
    category: 'CRYPTO',
    providerCode: 'CRYPTO_VAULT',
    allowedCountries: ['BR', 'CA', 'MX', 'AR', 'CO', 'PH', 'NZ'],
    blockedCountries: ['GB', 'US', 'SG', 'AE', 'SA', 'DE'],
    currencies: ['USD'],
    feeBps: 0,
    minAmountMinor: 1000,
    maxAmountMinor: 50000000,
    requiresCryptoLicense: true,
    isDemoSupported: false,
  },
];
