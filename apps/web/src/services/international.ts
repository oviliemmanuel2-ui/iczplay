import { apiFetch } from './api';

export interface CountryMarket {
  isoCode: string;
  name: string;
  region: string;
  defaultCurrency: string;
  defaultTimezone: string;
  defaultLanguage: string;
  minAge: number;
  bettingStatus: string;
  realMoneyAllowed: boolean;
  allowed: boolean;
  regulatoryNote: string | null;
}

export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  decimals: number;
  locale: string;
  rateToUsdScaled6: number;
  minStakeMinor: number;
  maxStakeMinor: number;
  maxPayoutMinor: number;
  minDepositMinor: number;
  maxWithdrawalMinor: number;
  quickStakesMajor: number[];
}

export interface InternationalConfigResponse {
  countries: CountryMarket[];
  currencies: CurrencyOption[];
  detectedCountry: CountryMarket;
  demoMode: boolean;
  realMoneyEnabled: boolean;
  regions: string[];
}

export async function fetchInternationalConfig(): Promise<InternationalConfigResponse> {
  return apiFetch<InternationalConfigResponse>('/international/config');
}

export async function checkJurisdiction(country: string): Promise<CountryMarket> {
  return apiFetch<CountryMarket>(`/international/jurisdiction-check?country=${encodeURIComponent(country)}`);
}
