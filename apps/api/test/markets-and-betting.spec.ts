import {
  calculateCashOutOfferMinor,
  calculateSystemBetSummary,
  DEFAULT_MARKET_TEMPLATES,
  formatOddsByFormat,
  getDefaultOddsFormatForCountry,
  getMarketCategory,
  INTERNATIONAL_SPORTS_CATALOG,
  MARKET_CATEGORIES,
} from '@iczplay/shared';
import { BetslipService } from '../src/betslip/betslip.service';
import type { PrismaService } from '../src/prisma/prisma.service';
import { evaluateSelectionOutcome } from '../src/settlements/settlement-evaluator';
import type { LiveSnapshotEvent, SportsSyncService } from '../src/sports/sports-sync.service';

describe('ICZPLAY Complete International Markets, Odds Formats, Bet Builder, System Bets & Settlement', () => {
  test('Supports 33 international sports including Esports titles and all 9 market categories', () => {
    const slugs = INTERNATIONAL_SPORTS_CATALOG.map((s) => s.slug);
    expect(slugs.length).toBeGreaterThanOrEqual(33);
    expect(slugs).toEqual(
      expect.arrayContaining(['darts', 'snooker', 'golf', 'horse-racing', 'esports', 'football', 'formula-1', 'futsal']),
    );

    const catCodes = MARKET_CATEGORIES.map((c) => c.code);
    expect(catCodes).toEqual([
      'MAIN',
      'TOTALS',
      'HANDICAP',
      'HALF_TIME',
      'CORNERS',
      'CARDS',
      'PLAYERS',
      'OUTRIGHTS',
      'SPECIALS',
    ]);

    expect(getMarketCategory('1X2')).toBe('MAIN');
    expect(getMarketCategory('OVER_UNDER')).toBe('TOTALS');
    expect(getMarketCategory('ASIAN_HANDICAP')).toBe('HANDICAP');
    expect(getMarketCategory('HT_FT')).toBe('HALF_TIME');
    expect(getMarketCategory('TOTAL_CORNERS')).toBe('CORNERS');
    expect(getMarketCategory('TOTAL_CARDS')).toBe('CARDS');
    expect(getMarketCategory('PLAYER_PROPS')).toBe('PLAYERS');
    expect(getMarketCategory('OUTRIGHT_WINNER')).toBe('OUTRIGHTS');
    expect(getMarketCategory('CORRECT_SCORE')).toBe('SPECIALS');
    expect(DEFAULT_MARKET_TEMPLATES.length).toBeGreaterThanOrEqual(50);
  });

  test('Regional odds formats convert DECIMAL, FRACTIONAL & AMERICAN accurately', () => {
    expect(formatOddsByFormat(250, 'DECIMAL')).toBe('2.50');
    expect(formatOddsByFormat(250, 'FRACTIONAL')).toBe('3/2');
    expect(formatOddsByFormat(150, 'FRACTIONAL')).toBe('1/2');
    expect(formatOddsByFormat(250, 'AMERICAN')).toBe('+150');
    expect(formatOddsByFormat(150, 'AMERICAN')).toBe('-200');

    expect(getDefaultOddsFormatForCountry('US')).toBe('AMERICAN');
    expect(getDefaultOddsFormatForCountry('GB')).toBe('FRACTIONAL');
    expect(getDefaultOddsFormatForCountry('DE')).toBe('DECIMAL');
  });

  test('System bet combinations and BigInt cash-out math remain exact', () => {
    const doubles = calculateSystemBetSummary([200, 300, 150], 1000n, 'DOUBLES');
    expect(doubles.combinationCount).toBe(3);
    expect(doubles.totalStakeMinor).toBe(3000n);
    // Combos: (2.0*3.0=6.0 -> 6000) + (2.0*1.5=3.0 -> 3000) + (3.0*1.5=4.5 -> 4500) = 13500
    expect(doubles.maxPotentialPayoutMinor).toBe(13500n);

    const trixie = calculateSystemBetSummary([200, 200, 200], 500n, 'TRIXIE');
    expect(trixie.combinationCount).toBe(4);
    expect(trixie.totalStakeMinor).toBe(2000n);

    const patent = calculateSystemBetSummary([200, 200, 200], 500n, 'PATENT');
    expect(patent.combinationCount).toBe(7);

    const yankee = calculateSystemBetSummary([200, 200, 200, 200], 500n, 'YANKEE');
    expect(yankee.combinationCount).toBe(11);

    const cashOut = calculateCashOutOfferMinor({
      stakeMinor: 10000n,
      lockedCombinedOddsScaled: 400,
      currentLiveCombinedOddsScaled: 200,
      marginBps: 500,
      maxPayoutMinor: 40000n,
    });
    expect(cashOut).toBe(19000n);
  });

  test('Settlement evaluator handles extended markets, line suffixes, periods & void disruptions', () => {
    const evt = {
      status: 'FINISHED',
      homeScore: 2,
      awayScore: 1,
      htHomeScore: 0,
      htAwayScore: 1,
      totalCorners: 11,
      totalCards: 4,
    };

    expect(evaluateSelectionOutcome('1X2', null, 'HOME', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('OVER_UNDER', '2.5', 'OVER_2.5', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('OVER_UNDER', '2.5', 'UNDER_2.5', evt)).toBe('LOST');
    expect(evaluateSelectionOutcome('BTTS', null, 'YES', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('DOUBLE_CHANCE', null, '1X', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('DRAW_NO_BET', null, 'HOME', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('HT_RESULT', null, 'AWAY', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('HT_FT', null, 'AWAY_HOME', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('CORRECT_SCORE', null, '2-1', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('ASIAN_HANDICAP', '-1.5', 'HOME', evt)).toBe('LOST');
    expect(evaluateSelectionOutcome('HANDICAP', '+0.5', 'HOME_+0.5', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('POINT_SPREAD', '-0.5', 'HOME', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('RUN_LINE', '-1.5', 'HOME', evt)).toBe('LOST');
    expect(evaluateSelectionOutcome('PUCK_LINE', '-1.5', 'HOME', evt)).toBe('LOST');
    expect(evaluateSelectionOutcome('TOTAL_CORNERS', '10.5', 'OVER_10.5', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('TOTAL_CARDS', '4.5', 'UNDER_4.5', evt)).toBe('WON');
    expect(evaluateSelectionOutcome('TEAM_TOTALS', '1.5', 'HOME_OVER_1.5', evt)).toBe('WON');
    expect(
      evaluateSelectionOutcome('1X2', null, 'HOME', { ...evt, status: 'POSTPONED' }),
    ).toBe('VOID');
  });

  test('BetslipService.validateSelections supports BET_BUILDER & SYSTEM bets cleanly', async () => {
    const mkEvt = (id: string, home: string, away: string): LiveSnapshotEvent => ({
      id,
      externalRef: id,
      sportId: 'sport_football',
      competitionId: 'comp_epl',
      startTime: new Date(Date.now() + 7200_000).toISOString(),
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
        id: 'comp_epl',
        slug: 'epl',
        name: 'English Premier League',
        country: 'England',
        region: 'EUROPE',
        isFeatured: true,
      },
      homeTeam: { id: `team_${id}_h`, name: home, shortName: 'HOM' },
      awayTeam: { id: `team_${id}_a`, name: away, shortName: 'AWY' },
      markets: [
        {
          id: `${id}_m1`,
          eventId: id,
          type: '1X2',
          category: 'MAIN',
          name: 'Match Result',
          line: null,
          status: 'OPEN',
          isMain: true,
          selections: [
            { id: `${id}_m1_h`, marketId: `${id}_m1`, code: 'HOME', name: home, oddsScaled: 200, status: 'ACTIVE' },
            { id: `${id}_m1_a`, marketId: `${id}_m1`, code: 'AWAY', name: away, oddsScaled: 320, status: 'ACTIVE' },
          ],
        },
        {
          id: `${id}_m2`,
          eventId: id,
          type: 'OVER_UNDER',
          category: 'TOTALS',
          name: 'Total 2.5',
          line: '2.5',
          status: 'OPEN',
          isMain: false,
          selections: [
            { id: `${id}_m2_o`, marketId: `${id}_m2`, code: 'OVER_2.5', name: 'Over 2.5', oddsScaled: 180, status: 'ACTIVE' },
          ],
        },
      ],
      _count: { markets: 2 },
    });

    const events = [
      mkEvt('evt1', 'Arsenal', 'Chelsea'),
      mkEvt('evt2', 'Liverpool', 'Everton'),
      mkEvt('evt3', 'Real Madrid', 'Barcelona'),
    ];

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
      findLiveSnapshotEventById: jest.fn(async (id: string) => events.find((e) => e.id === id) || null),
    } as unknown as SportsSyncService;

    const service = new BetslipService(mockPrisma, mockSync);

    const builderOk = await service.validateSelections(
      [
        { eventId: 'evt1', marketId: 'evt1_m1', selectionId: 'evt1_m1_h', expectedOddsScaled: 200 },
        { eventId: 'evt1', marketId: 'evt1_m2', selectionId: 'evt1_m2_o', expectedOddsScaled: 180 },
      ],
      1000,
      { betType: 'BET_BUILDER' },
    );
    expect(builderOk.valid).toBe(true);
    expect(builderOk.combinedOddsScaled).toBe(360);
    expect(builderOk.potentialPayoutKobo).toBe(3600);

    const builderSameMarketFail = await service.validateSelections(
      [
        { eventId: 'evt1', marketId: 'evt1_m1', selectionId: 'evt1_m1_h', expectedOddsScaled: 200 },
        { eventId: 'evt1', marketId: 'evt1_m1', selectionId: 'evt1_m1_a', expectedOddsScaled: 320 },
      ],
      1000,
      { betType: 'BET_BUILDER' },
    );
    expect(builderSameMarketFail.valid).toBe(false);

    const sysOk = await service.validateSelections(
      [
        { eventId: 'evt1', marketId: 'evt1_m1', selectionId: 'evt1_m1_h', expectedOddsScaled: 200 },
        { eventId: 'evt2', marketId: 'evt2_m1', selectionId: 'evt2_m1_h', expectedOddsScaled: 200 },
        { eventId: 'evt3', marketId: 'evt3_m1', selectionId: 'evt3_m1_h', expectedOddsScaled: 200 },
      ],
      1000,
      { betType: 'SYSTEM', systemRule: 'DOUBLES' },
    );
    expect(sysOk.valid).toBe(true);
    expect(sysOk.systemSummary?.combinationCount).toBe(3);
    expect(sysOk.systemSummary?.totalStakeKobo).toBe(3000);
    expect(sysOk.systemSummary?.maxPotentialPayoutKobo).toBe(12000);
  });
});
