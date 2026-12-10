'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CurrencyConfig,
  DEFAULT_INTERNATIONAL_COUNTRIES,
  formatMoney,
  formatOddsByFormat,
  getCurrencyConfig,
  getDefaultOddsFormatForCountry,
  OddsFormat,
  SUPPORTED_CURRENCIES,
} from '@iczplay/shared';
import {
  CountryMarket,
  CurrencyOption,
  fetchInternationalConfig,
} from '@/services/international';
import { useAuth } from './AuthContext';

interface LocaleContextValue {
  countries: CountryMarket[];
  currencies: CurrencyOption[];
  selectedCountry: string;
  countryInfo: CountryMarket;
  currency: string;
  currencyConfig: CurrencyConfig;
  timezone: string;
  language: string;
  oddsFormat: OddsFormat;
  isJurisdictionRestricted: boolean;
  setCountry: (isoCode: string) => void;
  setCurrency: (code: string) => void;
  setTimezone: (tz: string) => void;
  setOddsFormat: (fmt: OddsFormat) => void;
  formatAmount: (minorUnits: number | bigint, overrideCurrency?: string, showDecimals?: boolean) => string;
  formatMatchTime: (isoDate: string) => string;
  formatOddsDisplay: (oddsScaled: number) => string;
}

const STORAGE_KEY = 'iczplay_locale_v1';

const FALLBACK_COUNTRIES: CountryMarket[] = DEFAULT_INTERNATIONAL_COUNTRIES.map((c) => ({
  ...c,
  allowed: c.bettingStatus !== 'RESTRICTED',
}));

const FALLBACK_CURRENCIES: CurrencyOption[] = Object.values(SUPPORTED_CURRENCIES);

const LocaleContext = createContext<LocaleContextValue>({
  countries: FALLBACK_COUNTRIES,
  currencies: FALLBACK_CURRENCIES,
  selectedCountry: 'GB',
  countryInfo: FALLBACK_COUNTRIES[0],
  currency: 'USD',
  currencyConfig: getCurrencyConfig('USD'),
  timezone: 'UTC',
  language: 'en',
  oddsFormat: 'DECIMAL',
  isJurisdictionRestricted: false,
  setCountry: () => {},
  setCurrency: () => {},
  setTimezone: () => {},
  setOddsFormat: () => {},
  formatAmount: (minor, cur) => formatMoney(minor, cur || 'USD'),
  formatMatchTime: (iso) => new Date(iso).toLocaleString(),
  formatOddsDisplay: (odds) => formatOddsByFormat(odds, 'DECIMAL'),
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [countries, setCountries] = useState<CountryMarket[]>(FALLBACK_COUNTRIES);
  const [currencies, setCurrencies] = useState<CurrencyOption[]>(FALLBACK_CURRENCIES);
  const [selectedCountry, setSelectedCountryState] = useState<string>('GB');
  const [currency, setCurrencyState] = useState<string>('USD');
  const [timezone, setTimezoneState] = useState<string>('UTC');
  const [language, setLanguageState] = useState<string>('en');
  const [oddsFormat, setOddsFormatState] = useState<OddsFormat>('DECIMAL');

  useEffect(() => {
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (browserTz) setTimezoneState(browserTz);

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          country?: string;
          currency?: string;
          timezone?: string;
          language?: string;
          oddsFormat?: OddsFormat;
        };
        if (parsed.country) setSelectedCountryState(parsed.country);
        if (parsed.currency) setCurrencyState(parsed.currency);
        if (parsed.timezone) setTimezoneState(parsed.timezone);
        if (parsed.language) setLanguageState(parsed.language);
        if (parsed.oddsFormat) setOddsFormatState(parsed.oddsFormat);
      }
    } catch {
      // ignore storage errors
    }

    void fetchInternationalConfig()
      .then((cfg) => {
        if (cfg.countries?.length) setCountries(cfg.countries);
        if (cfg.currencies?.length) setCurrencies(cfg.currencies);
        if (!localStorage.getItem(STORAGE_KEY) && cfg.detectedCountry) {
          setSelectedCountryState(cfg.detectedCountry.isoCode);
          setCurrencyState(cfg.detectedCountry.defaultCurrency);
          setLanguageState(cfg.detectedCountry.defaultLanguage || 'en');
          setOddsFormatState(getDefaultOddsFormatForCountry(cfg.detectedCountry.isoCode));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    if (user.wallet?.currency) {
      setCurrencyState(user.wallet.currency);
    }
    if (user.profile?.country) {
      setSelectedCountryState(user.profile.country);
    }
    if (user.profile?.timezone) {
      setTimezoneState(user.profile.timezone);
    }
  }, [user]);

  const persist = useCallback(
    (next: {
      country: string;
      currency: string;
      timezone: string;
      language: string;
      oddsFormat: OddsFormat;
    }) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    },
    [],
  );

  const setCountry = useCallback(
    (isoCode: string) => {
      const code = isoCode.trim().toUpperCase();
      const match = countries.find((c) => c.isoCode === code);
      const nextCurrency = match?.defaultCurrency || currency;
      const nextTz = match?.defaultTimezone || timezone;
      const nextLang = match?.defaultLanguage || language;
      const nextOddsFormat = getDefaultOddsFormatForCountry(code);
      setSelectedCountryState(code);
      setCurrencyState(nextCurrency);
      setTimezoneState(nextTz);
      setLanguageState(nextLang);
      setOddsFormatState(nextOddsFormat);
      persist({
        country: code,
        currency: nextCurrency,
        timezone: nextTz,
        language: nextLang,
        oddsFormat: nextOddsFormat,
      });
    },
    [countries, currency, timezone, language, persist],
  );

  const setCurrency = useCallback(
    (code: string) => {
      const next = code.trim().toUpperCase();
      setCurrencyState(next);
      persist({ country: selectedCountry, currency: next, timezone, language, oddsFormat });
    },
    [selectedCountry, timezone, language, oddsFormat, persist],
  );

  const setTimezone = useCallback(
    (tz: string) => {
      setTimezoneState(tz);
      persist({ country: selectedCountry, currency, timezone: tz, language, oddsFormat });
    },
    [selectedCountry, currency, language, oddsFormat, persist],
  );

  const setOddsFormat = useCallback(
    (fmt: OddsFormat) => {
      setOddsFormatState(fmt);
      persist({ country: selectedCountry, currency, timezone, language, oddsFormat: fmt });
    },
    [selectedCountry, currency, timezone, language, persist],
  );

  const countryInfo = useMemo(
    () =>
      countries.find((c) => c.isoCode === selectedCountry || c.name === selectedCountry) ||
      countries[0] ||
      FALLBACK_COUNTRIES[0],
    [countries, selectedCountry],
  );

  const currencyConfig = useMemo(() => {
    const dbCur = currencies.find((c) => c.code === currency);
    const shared = getCurrencyConfig(currency);
    return dbCur ? { ...shared, ...dbCur } : shared;
  }, [currencies, currency]);

  const formatAmount = useCallback(
    (minorUnits: number | bigint, overrideCurrency?: string, showDecimals = true) =>
      formatMoney(minorUnits, overrideCurrency || currency, showDecimals),
    [currency],
  );

  const formatMatchTime = useCallback(
    (isoDate: string) => {
      try {
        return new Intl.DateTimeFormat(currencyConfig.locale || 'en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZone: timezone || 'UTC',
        }).format(new Date(isoDate));
      } catch {
        return new Date(isoDate).toLocaleString();
      }
    },
    [currencyConfig.locale, timezone],
  );

  const formatOddsDisplay = useCallback(
    (oddsScaled: number) => formatOddsByFormat(oddsScaled, oddsFormat),
    [oddsFormat],
  );

  return (
    <LocaleContext.Provider
      value={{
        countries,
        currencies,
        selectedCountry,
        countryInfo,
        currency,
        currencyConfig,
        timezone,
        language,
        oddsFormat,
        isJurisdictionRestricted: !countryInfo.allowed,
        setCountry,
        setCurrency,
        setTimezone,
        setOddsFormat,
        formatAmount,
        formatMatchTime,
        formatOddsDisplay,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
