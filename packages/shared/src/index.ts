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
  const combined = (numerator * scaleOut + denominator / 2n) / denominator;
  return Number(combined);
}

/**
 * Compute exact potential payout in minor currency units using BigInt (floor to nearest minor unit).
 * Example: stake 100_000 (1,000.00), odds [180, 200, 150] -> 540_000 (5,400.00).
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
  { slug: 'football', name: 'Football', icon: '⚽', displayOrder: 1 },
  { slug: 'basketball', name: 'Basketball', icon: '🏀', displayOrder: 2 },
  { slug: 'tennis', name: 'Tennis', icon: '🎾', displayOrder: 3 },
  { slug: 'cricket', name: 'Cricket', icon: '🏏', displayOrder: 4 },
  { slug: 'rugby', name: 'Rugby', icon: '🏉', displayOrder: 5 },
  { slug: 'baseball', name: 'Baseball', icon: '⚾', displayOrder: 6 },
  { slug: 'ice-hockey', name: 'Ice Hockey', icon: '🏒', displayOrder: 7 },
  { slug: 'american-football', name: 'American Football', icon: '🏈', displayOrder: 8 },
  { slug: 'volleyball', name: 'Volleyball', icon: '🏐', displayOrder: 9 },
  { slug: 'boxing', name: 'Boxing', icon: '🥊', displayOrder: 10 },
  { slug: 'mma', name: 'MMA', icon: '🥋', displayOrder: 11 },
  { slug: 'handball', name: 'Handball', icon: '🤾', displayOrder: 12 },
  { slug: 'table-tennis', name: 'Table Tennis', icon: '🏓', displayOrder: 13 },
  { slug: 'badminton', name: 'Badminton', icon: '🏸', displayOrder: 14 },
  { slug: 'motorsport', name: 'Motorsport', icon: '🏎️', displayOrder: 15 },
  { slug: 'esports', name: 'Esports', icon: '🎮', displayOrder: 16, isEsports: true },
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

export enum MarketType {
  MATCH_WINNER_1X2 = '1X2',
  OVER_UNDER = 'OVER_UNDER',
  BTTS = 'BTTS',
  DOUBLE_CHANCE = 'DOUBLE_CHANCE',
  CORRECT_SCORE = 'CORRECT_SCORE',
  HALF_TIME_RESULT = 'HALF_TIME_RESULT',
  HT_FT = 'HT_FT',
  DRAW_NO_BET = 'DRAW_NO_BET',
  ASIAN_HANDICAP = 'ASIAN_HANDICAP',
  TOTAL_CORNERS = 'TOTAL_CORNERS',
  TOTAL_CARDS = 'TOTAL_CARDS',
  MONEYLINE = 'MONEYLINE',
  POINT_SPREAD = 'POINT_SPREAD',
  PLAYER_PROPS = 'PLAYER_PROPS',
  OUTRIGHT_WINNER = 'OUTRIGHT_WINNER',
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
