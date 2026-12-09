import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  DEFAULT_INTERNATIONAL_COUNTRIES,
  SUPPORTED_CURRENCIES,
  getCurrencyConfig,
} from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface ResolvedJurisdiction {
  isoCode: string;
  name: string;
  region: string;
  defaultCurrency: string;
  defaultTimezone: string;
  defaultLanguage: string;
  minAge: number;
  bettingStatus: string;
  realMoneyAllowed: boolean;
  isActive: boolean;
  allowed: boolean;
  regulatoryNote: string | null;
}

@Injectable()
export class InternationalService {
  constructor(private readonly prisma: PrismaService) {}

  async listCountries(region?: string): Promise<ResolvedJurisdiction[]> {
    const dbCountries = await this.prisma.country
      .findMany({
        where: {
          isActive: true,
          ...(region ? { region: region.toUpperCase() } : {}),
        },
        orderBy: [{ region: 'asc' }, { name: 'asc' }],
      })
      .catch(() => []);

    if (dbCountries.length > 0) {
      return dbCountries.map((c) => ({
        isoCode: c.isoCode,
        name: c.name,
        region: c.region,
        defaultCurrency: c.defaultCurrency,
        defaultTimezone: c.defaultTimezone,
        defaultLanguage: c.defaultLanguage,
        minAge: c.minAge,
        bettingStatus: c.bettingStatus,
        realMoneyAllowed: c.realMoneyAllowed,
        isActive: c.isActive,
        allowed: c.isActive && c.bettingStatus !== 'RESTRICTED',
        regulatoryNote: c.regulatoryNote,
      }));
    }

    const fallback = region
      ? DEFAULT_INTERNATIONAL_COUNTRIES.filter((c) => c.region === region.toUpperCase())
      : DEFAULT_INTERNATIONAL_COUNTRIES;

    return fallback.map((c) => ({
      ...c,
      isActive: true,
      allowed: c.bettingStatus !== 'RESTRICTED',
    }));
  }

  async listCurrencies() {
    const dbCurrencies = await this.prisma.currency
      .findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' },
      })
      .catch(() => []);

    if (dbCurrencies.length > 0) {
      return dbCurrencies.map((c) => ({
        code: c.code,
        symbol: c.symbol,
        name: c.name,
        decimals: c.decimals,
        locale: c.locale,
        rateToUsdScaled6: Number(c.rateToUsdScaled6),
        minStakeMinor: Number(c.minStakeMinor),
        maxStakeMinor: Number(c.maxStakeMinor),
        maxPayoutMinor: Number(c.maxPayoutMinor),
        minDepositMinor: Number(c.minDepositMinor),
        maxWithdrawalMinor: Number(c.maxWithdrawalMinor),
        quickStakesMajor: getCurrencyConfig(c.code).quickStakesMajor,
        isActive: c.isActive,
        rateUpdatedAt: c.rateUpdatedAt,
      }));
    }

    return Object.values(SUPPORTED_CURRENCIES).map((c) => ({
      ...c,
      isActive: true,
    }));
  }

  async resolveJurisdiction(countryOrIso?: string): Promise<ResolvedJurisdiction> {
    const raw = (countryOrIso || 'GB').trim();
    const upper = raw.toUpperCase();

    const dbMatch = await this.prisma.country
      .findFirst({
        where: {
          OR: [{ isoCode: upper }, { name: raw }],
        },
      })
      .catch(() => null);

    if (dbMatch) {
      return {
        isoCode: dbMatch.isoCode,
        name: dbMatch.name,
        region: dbMatch.region,
        defaultCurrency: dbMatch.defaultCurrency,
        defaultTimezone: dbMatch.defaultTimezone,
        defaultLanguage: dbMatch.defaultLanguage,
        minAge: dbMatch.minAge,
        bettingStatus: dbMatch.bettingStatus,
        realMoneyAllowed: dbMatch.realMoneyAllowed,
        isActive: dbMatch.isActive,
        allowed: dbMatch.isActive && dbMatch.bettingStatus !== 'RESTRICTED',
        regulatoryNote: dbMatch.regulatoryNote,
      };
    }

    const fallback =
      DEFAULT_INTERNATIONAL_COUNTRIES.find(
        (c) => c.isoCode === upper || c.name.toLowerCase() === raw.toLowerCase(),
      ) || DEFAULT_INTERNATIONAL_COUNTRIES[0];

    return {
      ...fallback,
      isActive: true,
      allowed: fallback.bettingStatus !== 'RESTRICTED',
    };
  }

  async assertJurisdictionAllowed(countryOrIso?: string): Promise<ResolvedJurisdiction> {
    const jurisdiction = await this.resolveJurisdiction(countryOrIso);
    if (!jurisdiction.allowed) {
      throw new ForbiddenException(
        `Betting services are restricted in ${jurisdiction.name} (${jurisdiction.isoCode}): ${jurisdiction.regulatoryNote || 'Local regulatory restrictions apply.'}`,
      );
    }
    return jurisdiction;
  }

  async getCurrencyLimits(currencyCode?: string) {
    const code = (currencyCode || 'USD').trim().toUpperCase();
    const dbCur = await this.prisma.currency
      .findUnique({ where: { code } })
      .catch(() => null);

    if (dbCur) {
      return {
        code: dbCur.code,
        symbol: dbCur.symbol,
        decimals: dbCur.decimals,
        locale: dbCur.locale,
        rateToUsdScaled6: dbCur.rateToUsdScaled6,
        minStakeMinor: dbCur.minStakeMinor,
        maxStakeMinor: dbCur.maxStakeMinor,
        maxPayoutMinor: dbCur.maxPayoutMinor,
        minDepositMinor: dbCur.minDepositMinor,
        maxWithdrawalMinor: dbCur.maxWithdrawalMinor,
      };
    }

    const cfg = getCurrencyConfig(code);
    return {
      code: cfg.code,
      symbol: cfg.symbol,
      decimals: cfg.decimals,
      locale: cfg.locale,
      rateToUsdScaled6: BigInt(cfg.rateToUsdScaled6),
      minStakeMinor: BigInt(cfg.minStakeMinor),
      maxStakeMinor: BigInt(cfg.maxStakeMinor),
      maxPayoutMinor: BigInt(cfg.maxPayoutMinor),
      minDepositMinor: BigInt(cfg.minDepositMinor),
      maxWithdrawalMinor: BigInt(cfg.maxWithdrawalMinor),
    };
  }

  async getInternationalConfig(detectedCountryIso?: string) {
    const [countries, currencies] = await Promise.all([
      this.listCountries(),
      this.listCurrencies(),
    ]);

    const detected = await this.resolveJurisdiction(detectedCountryIso || 'GB');

    return {
      countries,
      currencies,
      detectedCountry: detected,
      demoMode: (process.env.DEMO_MODE ?? 'true') === 'true',
      realMoneyEnabled: process.env.REAL_MONEY_ENABLED === 'true',
      regions: [
        'AFRICA',
        'EUROPE',
        'NORTH_AMERICA',
        'SOUTH_AMERICA',
        'ASIA',
        'MIDDLE_EAST',
        'OCEANIA',
      ],
    };
  }
}
