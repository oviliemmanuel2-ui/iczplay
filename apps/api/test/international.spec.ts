import {
  convertMinorUnits,
  DEFAULT_INTERNATIONAL_COUNTRIES,
  formatMoney,
  INTERNATIONAL_SPORTS_CATALOG,
  majorToMinorUnits,
  minorToMajorUnits,
  SUPPORTED_CURRENCIES,
} from '@iczplay/shared';
import {
  americanOddsToDecimalScaled,
  ApiSportsAdapter,
  EspnPublicSportsAdapter,
  TheOddsApiAdapter,
} from '../src/sports/sports-providers';
import { isDatabaseUnavailableError } from '../src/common/prisma-exception.filter';
import { BetslipService } from '../src/betslip/betslip.service';
import type { PrismaService } from '../src/prisma/prisma.service';
import type { LiveSnapshotEvent, SportsSyncService } from '../src/sports/sports-sync.service';

describe('ICZPLAY International Markets, Multi-Currency & External Provider Tests', () => {
  test('Multi-currency minor unit conversions avoid float drift across international currencies', () => {
    expect(majorToMinorUnits(19.99, 'USD')).toBe(1999);
    expect(majorToMinorUnits(0.1 + 0.2, 'EUR')).toBe(30);
    expect(majorToMinorUnits('250.50', 'GBP')).toBe(25050);
    expect(majorToMinorUnits('1000.50', 'NGN')).toBe(100050);
    expect(minorToMajorUnits(25050, 'GBP')).toBe(250.5);

    expect(formatMoney(1999, 'USD')).toContain('19.99');
    expect(formatMoney(1999, 'GBP')).toContain('19.99');
    expect(formatMoney(1999, 'EUR')).toContain('19.99');
    expect(formatMoney(100000, 'KES')).toContain('1,000.00');
  });

  test('BigInt FX currency conversion maintains exact fixed-point precision', () => {
    const usdRate = BigInt(SUPPORTED_CURRENCIES.USD.rateToUsdScaled6); // 1_000_000n
    const eurRate = BigInt(SUPPORTED_CURRENCIES.EUR.rateToUsdScaled6); // 920_000n
    const convertedEurCents = convertMinorUnits(100_00n, usdRate, eurRate, 2, 2);
    expect(convertedEurCents).toBe(92_00n);

    const roundTripUsd = convertMinorUnits(92_00n, eurRate, usdRate, 2, 2);
    expect(roundTripUsd).toBe(100_00n);
  });

  test('International markets cover all 7 world regions and enforce jurisdiction status', () => {
    const regions = new Set(DEFAULT_INTERNATIONAL_COUNTRIES.map((c) => c.region));
    expect(regions).toEqual(
      new Set([
        'AFRICA',
        'EUROPE',
        'NORTH_AMERICA',
        'SOUTH_AMERICA',
        'ASIA',
        'MIDDLE_EAST',
        'OCEANIA',
      ]),
    );

    const uk = DEFAULT_INTERNATIONAL_COUNTRIES.find((c) => c.isoCode === 'GB');
    expect(uk?.defaultCurrency).toBe('GBP');
    expect(uk?.realMoneyAllowed).toBe(false);

    const restricted = DEFAULT_INTERNATIONAL_COUNTRIES.find((c) => c.isoCode === 'SG');
    expect(restricted?.bettingStatus).toBe('RESTRICTED');
  });

  test('International sports catalog covers all 16 required sports', () => {
    const slugs = INTERNATIONAL_SPORTS_CATALOG.map((s) => s.slug);
    expect(slugs).toEqual(
      expect.arrayContaining([
        'football',
        'basketball',
        'tennis',
        'cricket',
        'rugby',
        'baseball',
        'ice-hockey',
        'american-football',
        'volleyball',
        'boxing',
        'mma',
        'handball',
        'table-tennis',
        'badminton',
        'motorsport',
        'esports',
      ]),
    );
  });

  test('External sports provider adapters report unconfigured safely without faking data', async () => {
    const origOdds = process.env.THE_ODDS_API_KEY;
    const origSports = process.env.API_SPORTS_KEY;
    delete process.env.THE_ODDS_API_KEY;
    delete process.env.API_SPORTS_KEY;

    try {
      const oddsAdapter = new TheOddsApiAdapter();
      const apiSportsAdapter = new ApiSportsAdapter();

      expect(oddsAdapter.isConfigured()).toBe(false);
      expect(apiSportsAdapter.isConfigured()).toBe(false);

      const oddsHealth = await oddsAdapter.checkHealth();
      const sportsHealth = await apiSportsAdapter.checkHealth();
      expect(oddsHealth.configured).toBe(false);
      expect(oddsHealth.ok).toBe(false);
      expect(sportsHealth.configured).toBe(false);
      expect(sportsHealth.ok).toBe(false);

      const oddsRes = await oddsAdapter.fetchFixturesAndOdds();
      const sportsRes = await apiSportsAdapter.fetchFixturesAndOdds();
      expect(oddsRes.events).toEqual([]);
      expect(sportsRes.events).toEqual([]);
    } finally {
      if (origOdds !== undefined) process.env.THE_ODDS_API_KEY = origOdds;
      if (origSports !== undefined) process.env.API_SPORTS_KEY = origSports;
    }
  });

  test('americanOddsToDecimalScaled converts American odds to integer x100 scaled decimal odds', () => {
    expect(americanOddsToDecimalScaled('+195')).toBe(295);
    expect(americanOddsToDecimalScaled(-140)).toBe(171);
    expect(americanOddsToDecimalScaled('EVEN')).toBe(200);
    expect(americanOddsToDecimalScaled(0)).toBeNull();
    expect(americanOddsToDecimalScaled(undefined)).toBeNull();
    expect(americanOddsToDecimalScaled('invalid')).toBeNull();
  });

  test('EspnPublicSportsAdapter defaults to enabled and respects ESPN_FEED_ENABLED=false', () => {
    const origEspn = process.env.ESPN_FEED_ENABLED;
    delete process.env.ESPN_FEED_ENABLED;
    try {
      const adapter = new EspnPublicSportsAdapter();
      expect(adapter.isConfigured()).toBe(true);

      process.env.ESPN_FEED_ENABLED = 'false';
      expect(adapter.isConfigured()).toBe(false);
    } finally {
      if (origEspn === undefined) {
        delete process.env.ESPN_FEED_ENABLED;
      } else {
        process.env.ESPN_FEED_ENABLED = origEspn;
      }
    }
  });

  test('isDatabaseUnavailableError detects Prisma connection/protocol errors but ignores app errors', () => {
    expect(
      isDatabaseUnavailableError(
        new Error('Error validating datasource `db`: the URL must start with the protocol `mysql://`.'),
      ),
    ).toBe(true);
    expect(isDatabaseUnavailableError(new Error("Can't reach database server at `127.0.0.1:3306`"))).toBe(true);
    expect(isDatabaseUnavailableError(new Error('connect ECONNREFUSED 127.0.0.1:3306'))).toBe(true);
    expect(isDatabaseUnavailableError(new Error('Invalid bet stake amount'))).toBe(false);
    expect(isDatabaseUnavailableError(null)).toBe(false);
  });

  test('BetslipService.validateSelections enforces duplicate-event check and validates live snapshot fallback', async () => {
    const mockSnapshotEvent: LiveSnapshotEvent = {
      id: 'espn_epl_1001',
      externalRef: 'espn_epl_1001',
      sportId: 'sport_football',
      competitionId: 'comp_english-premier-league',
      startTime: new Date(Date.now() + 3600_000).toISOString(),
      status: 'UPCOMING',
      homeScore: 0,
      awayScore: 0,
      matchMinute: null,
      period: null,
      isFeatured: true,
      providerCode: 'ESPN_LIVE_FEED',
      lastSyncedAt: new Date().toISOString(),
      isSimulated: false,
      statsJson: null,
      sport: { id: 'sport_football', slug: 'football', name: 'Football', icon: '⚽', displayOrder: 1 },
      competition: {
        id: 'comp_english-premier-league',
        slug: 'english-premier-league',
        name: 'English Premier League',
        country: 'England',
        region: 'EUROPE',
        isFeatured: true,
      },
      homeTeam: { id: 'team_arsenal', name: 'Arsenal', shortName: 'ARS' },
      awayTeam: { id: 'team_chelsea', name: 'Chelsea', shortName: 'CHE' },
      markets: [
        {
          id: 'mkt_1',
          eventId: 'espn_epl_1001',
          type: '1X2',
          category: 'MAIN',
          name: 'Match Result (1X2)',
          line: null,
          status: 'OPEN',
          isMain: true,
          selections: [
            { id: 'sel_home', marketId: 'mkt_1', code: 'HOME', name: 'Arsenal', oddsScaled: 195, status: 'ACTIVE' },
            { id: 'sel_away', marketId: 'mkt_1', code: 'AWAY', name: 'Chelsea', oddsScaled: 360, status: 'ACTIVE' },
          ],
        },
      ],
      _count: { markets: 1 },
    };

    const mockPrisma = {
      selection: {
        findMany: jest
          .fn()
          .mockRejectedValue(
            new Error('Error validating datasource `db`: the URL must start with the protocol `mysql://`.'),
          ),
      },
    } as unknown as PrismaService;

    const mockSync = {
      findLiveSnapshotEventById: jest.fn().mockResolvedValue(mockSnapshotEvent),
    } as unknown as SportsSyncService;

    const service = new BetslipService(mockPrisma, mockSync);

    const validResult = await service.validateSelections(
      [{ eventId: 'espn_epl_1001', marketId: 'mkt_1', selectionId: 'sel_home', expectedOddsScaled: 195 }],
      1000,
    );
    expect(validResult.valid).toBe(true);
    expect(validResult.hasOddsChanges).toBe(false);
    expect(validResult.combinedOddsScaled).toBe(195);
    expect(validResult.potentialPayoutKobo).toBe(1950);

    const changedOddsResult = await service.validateSelections(
      [{ eventId: 'espn_epl_1001', marketId: 'mkt_1', selectionId: 'sel_home', expectedOddsScaled: 180 }],
      1000,
    );
    expect(changedOddsResult.valid).toBe(true);
    expect(changedOddsResult.hasOddsChanges).toBe(true);
    expect(changedOddsResult.oddsChanges).toEqual([
      { selectionId: 'sel_home', previous: 180, current: 195 },
    ]);

    const duplicateResult = await service.validateSelections(
      [
        { eventId: 'espn_epl_1001', marketId: 'mkt_1', selectionId: 'sel_home', expectedOddsScaled: 195 },
        { eventId: 'espn_epl_1001', marketId: 'mkt_1', selectionId: 'sel_away', expectedOddsScaled: 360 },
      ],
      1000,
    );
    expect(duplicateResult.valid).toBe(false);
    expect(duplicateResult.issues).toContain(
      'Multiple selections from the same match cannot be combined outside Bet Builder',
    );
  });
});
