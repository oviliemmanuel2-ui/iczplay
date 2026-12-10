import { BetslipService } from '../src/betslip/betslip.service';
import { CacheService } from '../src/common/cache.service';
import type { PrismaService } from '../src/prisma/prisma.service';
import type { RealtimeGateway } from '../src/realtime/realtime.gateway';
import {
  GeniusSportsAdapter,
  normalizeGeniusPushPayload,
  parseSportradarUofMessage,
  SportradarUofAdapter,
} from '../src/sports/enterprise-odds-providers';
import { TheOddsApiAdapter } from '../src/sports/sports-providers';
import { SportsSyncService } from '../src/sports/sports-sync.service';
import type { ISportsDataProvider } from '../src/sports/sports-provider.interface';

describe('ICZPLAY Multi-Provider Enterprise Odds Architecture & Market Engine', () => {
  const originalFetch = global.fetch;
  const savedEnv = { ...process.env };

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = { ...savedEnv };
  });

  test('Registers 5 priority-ordered providers with accurate capabilities and credential gating', () => {
    delete process.env.SPORTRADAR_UOF_ACCESS_TOKEN;
    delete process.env.GENIUS_SPORTS_CLIENT_ID;
    delete process.env.THE_ODDS_API_KEY;
    delete process.env.API_SPORTS_KEY;

    const cache = new CacheService();
    const prismaMock = {} as PrismaService;
    const realtimeMock = {
      emitMatchScore: jest.fn(),
      emitOddsUpdated: jest.fn(),
      emitMarketStatus: jest.fn(),
    } as unknown as RealtimeGateway;

    const sync = new SportsSyncService(prismaMock, cache, realtimeMock);
    const matrix = sync.getProviderEvaluationMatrix();

    expect(matrix.map((m) => [m.priority, m.code, m.role])).toEqual([
      [1, 'SPORTRADAR_UOF', 'PRIMARY'],
      [2, 'GENIUS_SPORTS', 'SECONDARY'],
      [3, 'THE_ODDS_API', 'AGGREGATOR'],
      [4, 'API_SPORTS', 'SUPPLEMENTAL'],
      [5, 'ESPN_LIVE_FEED', 'FALLBACK'],
    ]);

    const sr = matrix[0];
    expect(sr.configured).toBe(false);
    expect(sr.capabilities.transport).toBe('AMQP_091_REST');
    expect(sr.capabilities.supportsWebSocket).toBe(true);
    expect(sr.capabilities.realMoneyAuthorized).toBe(true);
    expect(sr.capabilities.requiredEnvVars).toContain('SPORTRADAR_UOF_ACCESS_TOKEN');

    const gs = matrix[1];
    expect(gs.configured).toBe(false);
    expect(gs.capabilities.transport).toBe('ABLY_PUSH_OAUTH_REST');
    expect(gs.capabilities.supportsPlayerProps).toBe(true);
    expect(gs.capabilities.requiredEnvVars).toContain('GENIUS_SPORTS_CLIENT_ID');

    const oddsApi = matrix[2];
    expect(oddsApi.capabilities.supportsPlayerProps).toBe(true);
    expect(oddsApi.capabilities.supportsHistoricalOdds).toBe(true);
    expect(oddsApi.capabilities.realMoneyAuthorized).toBe(false);

    const espn = matrix[4];
    expect(espn.configured).toBe(true);
  });

  test('Parses Sportradar UOF AMQP XML messages (odds_change, bet_stop, bet_settlement, alive)', () => {
    const oddsChange = parseSportradarUofMessage(`
      <odds_change event_id="sr:match:551234" product="1" timestamp="1733900000000">
        <odds>
          <market id="1" status="1">
            <outcome id="1" odds="2.10" active="1" />
            <outcome id="2" odds="3.40" active="1" />
            <outcome id="3" odds="3.60" active="1" />
          </market>
          <market id="18" specifiers="total=2.5" status="0">
            <outcome id="12" odds="1.85" active="0" />
          </market>
        </odds>
      </odds_change>
    `);
    expect(oddsChange.kind).toBe('ODDS_CHANGE');
    if (oddsChange.kind === 'ODDS_CHANGE') {
      expect(oddsChange.eventUrn).toBe('sr:match:551234');
      expect(oddsChange.markets).toHaveLength(2);
      expect(oddsChange.markets[0].status).toBe('OPEN');
      expect(oddsChange.markets[0].outcomes[0].oddsScaled).toBe(210);
      expect(oddsChange.markets[1].status).toBe('SUSPENDED');
      expect(oddsChange.markets[1].specifiers).toBe('total=2.5');
    }

    const betStop = parseSportradarUofMessage(
      `<bet_stop event_id="sr:match:551234" product="1" groups="all" />`,
    );
    expect(betStop).toEqual({
      kind: 'BET_STOP',
      eventUrn: 'sr:match:551234',
      producerId: 1,
      marketStatus: 'SUSPENDED',
      groups: 'all',
    });

    const settlement = parseSportradarUofMessage(`
      <bet_settlement event_id="sr:match:551234">
        <outcomes>
          <market id="1">
            <outcome id="1" result="1" />
            <outcome id="2" result="0" />
            <outcome id="3" result="0" void_factor="1" />
          </market>
        </outcomes>
      </bet_settlement>
    `);
    expect(settlement.kind).toBe('BET_SETTLEMENT');
    if (settlement.kind === 'BET_SETTLEMENT') {
      expect(settlement.markets[0].outcomes).toEqual([
        { id: '1', result: 'WON' },
        { id: '2', result: 'LOST' },
        { id: '3', result: 'VOID' },
      ]);
    }

    const alive = parseSportradarUofMessage(`<alive product="1" timestamp="1733900123000" />`);
    expect(alive).toEqual({
      kind: 'HEARTBEAT',
      producerId: 1,
      timestampMs: 1733900123000,
    });
  });

  test('Normalizes Genius Sports Betgenius push market messages (open & suspended)', () => {
    const openMarket = normalizeGeniusPushPayload({
      fixtureId: 'fx-9001',
      marketId: 'mkt-corners-10',
      marketType: 'total_corners',
      marketName: 'Total Corners Over/Under 9.5',
      sportSlug: 'football',
      line: '9.5',
      status: 'Open',
      selections: [
        { id: 'sel-o', name: 'Over 9.5', decimalOdds: 1.91, isActive: true },
        { id: 'sel-u', name: 'Under 9.5', decimalOdds: 1.87, isActive: true },
      ],
    });
    expect(openMarket).not.toBeNull();
    expect(openMarket?.type).toBe('PROVIDER_TOTAL_CORNERS');
    expect(openMarket?.category).toBe('CORNERS');
    expect(openMarket?.status).toBe('OPEN');
    expect(openMarket?.selections[0].oddsScaled).toBe(191);

    const suspendedMarket = normalizeGeniusPushPayload({
      fixtureId: 'fx-9001',
      marketId: 'mkt-1x2',
      marketType: '1X2',
      status: 'Suspended',
      selections: [{ id: 'sel-1', name: 'Home', decimalOdds: 2.25, isActive: false }],
    });
    expect(suspendedMarket?.status).toBe('SUSPENDED');
    expect(suspendedMarket?.selections[0].status).toBe('SUSPENDED');
  });

  test('TheOddsApiAdapter captures rate headers, multi-bookmaker quotes & per-event extended markets', async () => {
    process.env.THE_ODDS_API_KEY = 'test-odds-key';
    const adapter = new TheOddsApiAdapter();
    expect(adapter.isConfigured()).toBe(true);

    const mockFetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const headers = new Headers({
        'x-requests-remaining': '482',
        'x-requests-used': '18',
      });
      if (url.includes('/v4/sports/?')) {
        return new Response(JSON.stringify([{ key: 'soccer_epl', active: true }]), {
          status: 200,
          headers,
        });
      }
      if (url.includes('/events/evt_epl_1/markets?')) {
        return new Response(
          JSON.stringify({
            id: 'evt_epl_1',
            bookmakers: [
              {
                key: 'pinnacle',
                title: 'Pinnacle',
                markets: [{ key: 'h2h' }, { key: 'player_goal_scorer_anytime' }],
              },
            ],
          }),
          { status: 200, headers },
        );
      }
      if (url.includes('/events/evt_epl_1/odds?')) {
        return new Response(
          JSON.stringify({
            id: 'evt_epl_1',
            sport_key: 'soccer_epl',
            commence_time: new Date(Date.now() + 3600_000).toISOString(),
            home_team: 'Arsenal',
            away_team: 'Chelsea',
            bookmakers: [
              {
                key: 'pinnacle',
                title: 'Pinnacle',
                last_update: new Date().toISOString(),
                markets: [
                  {
                    key: 'player_goal_scorer_anytime',
                    outcomes: [
                      { name: 'Bukayo Saka', price: 2.65 },
                      { name: 'Cole Palmer', price: 2.95 },
                    ],
                  },
                ],
              },
            ],
          }),
          { status: 200, headers },
        );
      }
      if (url.includes('/soccer_epl/odds/')) {
        return new Response(
          JSON.stringify([
            {
              id: 'evt_epl_1',
              sport_key: 'soccer_epl',
              commence_time: new Date(Date.now() + 3600_000).toISOString(),
              home_team: 'Arsenal',
              away_team: 'Chelsea',
              bookmakers: [
                {
                  key: 'pinnacle',
                  title: 'Pinnacle',
                  last_update: new Date().toISOString(),
                  markets: [
                    {
                      key: 'h2h',
                      outcomes: [
                        { name: 'Arsenal', price: 1.95 },
                        { name: 'Draw', price: 3.6 },
                        { name: 'Chelsea', price: 3.9 },
                      ],
                    },
                  ],
                },
                {
                  key: 'bet365',
                  title: 'Bet365',
                  last_update: new Date().toISOString(),
                  markets: [
                    {
                      key: 'h2h',
                      outcomes: [
                        { name: 'Arsenal', price: 1.91 },
                        { name: 'Draw', price: 3.5 },
                        { name: 'Chelsea', price: 4.0 },
                      ],
                    },
                  ],
                },
              ],
            },
          ]),
          { status: 200, headers },
        );
      }
      if (url.includes('/scores/')) {
        return new Response(JSON.stringify([]), { status: 200, headers });
      }
      return new Response(JSON.stringify([]), { status: 404, headers });
    });

    global.fetch = mockFetch as unknown as typeof fetch;

    const res = await adapter.fetchFixturesAndOdds('football');
    expect(res.events).toHaveLength(1);
    expect(res.rateLimitRemaining).toBe(482);
    expect(res.rateLimitUsed).toBe(18);

    const mainSel = res.events[0].markets[0].selections[0];
    expect(mainSel.bookmakerQuotes?.length).toBeGreaterThanOrEqual(2);

    const ext = await adapter.fetchEventExtendedMarkets('theodds:evt_epl_1', 'football');
    expect(ext.some((m) => m.providerMarketKey === 'player_goal_scorer_anytime')).toBe(true);
  });

  test('SportsSyncService handles provider failover, deduplication, raw payloads, completeness & suspend/reopen', async () => {
    const cache = new CacheService();
    const prismaMock = {
      market: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
      providerEvent: { findMany: jest.fn().mockResolvedValue([]) },
      providerMarket: { findMany: jest.fn().mockResolvedValue([]) },
      sportsDataSource: { findMany: jest.fn().mockResolvedValue([]), upsert: jest.fn().mockResolvedValue({}) },
      providerHealthLog: { findMany: jest.fn().mockResolvedValue([]), create: jest.fn().mockResolvedValue({}) },
    } as unknown as PrismaService;
    const realtimeMock = {
      emitMatchScore: jest.fn(),
      emitOddsUpdated: jest.fn(),
      emitMarketStatus: jest.fn(),
    } as unknown as RealtimeGateway;

    const sync = new SportsSyncService(prismaMock, cache, realtimeMock);

    const failingPrimary: ISportsDataProvider = {
      code: 'SPORTRADAR_UOF',
      name: 'Mock Sportradar',
      priority: 1,
      role: 'PRIMARY',
      getCapabilities: () => new SportradarUofAdapter().getCapabilities(),
      isConfigured: () => true,
      checkHealth: async () => ({
        providerCode: 'SPORTRADAR_UOF',
        name: 'Mock Sportradar',
        configured: true,
        ok: false,
        message: 'Timeout',
      }),
      fetchFixturesAndOdds: async () => {
        throw new Error('Sportradar upstream 503');
      },
      syncOdds: async () => [],
    };

    const kickoff = new Date(Date.now() + 3600_000);
    const secondaryA: ISportsDataProvider = {
      code: 'GENIUS_SPORTS',
      name: 'Mock Genius',
      priority: 2,
      role: 'SECONDARY',
      getCapabilities: () => new GeniusSportsAdapter().getCapabilities(),
      isConfigured: () => true,
      checkHealth: async () => ({
        providerCode: 'GENIUS_SPORTS',
        name: 'Mock Genius',
        configured: true,
        ok: true,
        message: 'OK',
      }),
      fetchFixturesAndOdds: async () => ({
        providerCode: 'GENIUS_SPORTS',
        events: [
          {
            externalRef: 'gs_evt_1',
            providerCode: 'GENIUS_SPORTS',
            sportSlug: 'football',
            competition: {
              slug: 'epl',
              name: 'Premier League',
              sportSlug: 'football',
              country: 'England',
              region: 'EUROPE',
              externalKey: 'epl',
            },
            homeTeamName: 'Liverpool',
            awayTeamName: 'Everton',
            startTime: kickoff,
            status: 'UPCOMING',
            homeScore: 0,
            awayScore: 0,
            rawPayload: { fixtureId: 'gs_evt_1', source: 'genius' },
            markets: [
              {
                type: '1X2',
                name: 'Match Result',
                isMain: true,
                status: 'OPEN',
                selections: [
                  { code: 'HOME', name: 'Liverpool', oddsScaled: 155, status: 'ACTIVE' },
                  { code: 'DRAW', name: 'Draw', oddsScaled: 420, status: 'ACTIVE' },
                  { code: 'AWAY', name: 'Everton', oddsScaled: 600, status: 'ACTIVE' },
                ],
              },
            ],
          },
        ],
        scores: [],
        latencyMs: 42,
      }),
      syncOdds: async () => [],
    };

    const secondaryB: ISportsDataProvider = {
      code: 'THE_ODDS_API',
      name: 'Mock Odds API',
      priority: 3,
      role: 'AGGREGATOR',
      getCapabilities: () => new TheOddsApiAdapter().getCapabilities(),
      isConfigured: () => true,
      checkHealth: async () => ({
        providerCode: 'THE_ODDS_API',
        name: 'Mock Odds API',
        configured: true,
        ok: true,
        message: 'OK',
      }),
      fetchFixturesAndOdds: async () => ({
        providerCode: 'THE_ODDS_API',
        events: [
          {
            externalRef: 'theodds_evt_1',
            providerCode: 'THE_ODDS_API',
            sportSlug: 'football',
            competition: {
              slug: 'epl',
              name: 'Premier League',
              sportSlug: 'football',
              country: 'England',
              region: 'EUROPE',
              externalKey: 'epl',
            },
            homeTeamName: 'Liverpool',
            awayTeamName: 'Everton',
            startTime: kickoff,
            status: 'UPCOMING',
            homeScore: 0,
            awayScore: 0,
            rawPayload: { id: 'theodds_evt_1', source: 'theodds' },
            markets: [
              {
                type: '1X2',
                name: 'Match Result',
                isMain: true,
                status: 'OPEN',
                selections: [
                  { code: 'HOME', name: 'Liverpool', oddsScaled: 158, status: 'ACTIVE' },
                  { code: 'DRAW', name: 'Draw', oddsScaled: 410, status: 'ACTIVE' },
                  { code: 'AWAY', name: 'Everton', oddsScaled: 580, status: 'ACTIVE' },
                ],
              },
              {
                type: 'OVER_UNDER',
                name: 'Total Goals Over/Under 2.5',
                line: '2.5',
                isMain: false,
                status: 'OPEN',
                selections: [
                  { code: 'OVER', name: 'Over 2.5', oddsScaled: 175, status: 'ACTIVE' },
                  { code: 'UNDER', name: 'Under 2.5', oddsScaled: 205, status: 'ACTIVE' },
                ],
              },
            ],
          },
        ],
        scores: [],
        rateLimitRemaining: 320,
        rateLimitUsed: 180,
        latencyMs: 55,
      }),
      syncOdds: async () => [],
    };

    (sync as unknown as { providers: ISportsDataProvider[] }).providers = [
      failingPrimary,
      secondaryA,
      secondaryB,
    ];

    const report = await sync.getMarketCompletenessReport('football');
    expect(report.totalEvents).toBe(1);
    expect(report.totalMarkets).toBe(2);
    expect(report.availableMarketsCount).toBe(2);
    expect(report.importedMarketsCount).toBe(2);
    expect(report.availableOutcomesCount).toBe(5);
    expect(report.importedOutcomesCount).toBe(5);
    expect(report.providerApiErrors).toHaveLength(1);
    expect(report.providerApiErrors[0].providerCode).toBe('SPORTRADAR_UOF');

    const snapshot = await sync.getLiveProviderSnapshot({ sportSlug: 'football' });
    expect(snapshot[0].oddsComparisonCount).toBeGreaterThanOrEqual(2);
    expect(snapshot[0].providerRefs).toEqual({
      GENIUS_SPORTS: 'gs_evt_1',
      THE_ODDS_API: 'theodds_evt_1',
    });

    const rawInspect = await sync.getRawProviderPayload('gs_evt_1');
    expect(rawInspect.found).toBe(true);
    expect(rawInspect.inMemoryPayloads).toHaveLength(2);

    // Note suspendEventMarkets mutates the all:default snapshot cache if seeded
    cache.set('live-snapshot:all:default', snapshot, 60_000);
    const suspended = await sync.suspendEventMarkets('gs_evt_1', 'Test stop');
    expect(suspended.snapshotMarketsUpdated).toBe(2);
    expect(snapshot[0].markets[0].status).toBe('SUSPENDED');

    const reopened = await sync.reopenEventMarkets('gs_evt_1');
    expect(reopened.snapshotMarketsUpdated).toBe(2);
    expect(snapshot[0].markets[0].status).toBe('OPEN');
  });

  test('BetslipService rejects stale LIVE odds while accepting fresh LIVE odds', async () => {
    process.env.LIVE_STALE_ODDS_MAX_AGE_MS = '60000';
    const staleDate = new Date(Date.now() - 180_000);
    const freshDate = new Date(Date.now() - 10_000);

    const prismaStale = {
      selection: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'sel_1',
            code: 'HOME',
            name: 'Arsenal',
            oddsScaled: 210,
            status: 'ACTIVE',
            market: {
              id: 'mkt_1',
              eventId: 'evt_1',
              type: '1X2',
              name: 'Match Winner (1X2)',
              status: 'OPEN',
              lastOddsUpdatedAt: staleDate,
              event: {
                id: 'evt_1',
                status: 'LIVE',
                homeTeam: { name: 'Arsenal' },
                awayTeam: { name: 'Chelsea' },
              },
            },
          },
        ]),
      },
    } as unknown as PrismaService;

    const betslipStale = new BetslipService(prismaStale, {} as SportsSyncService);
    const resStale = await betslipStale.validateSelections(
      [{ eventId: 'evt_1', marketId: 'mkt_1', selectionId: 'sel_1', expectedOddsScaled: 210 }],
      1000,
    );
    expect(resStale.valid).toBe(false);
    expect(resStale.issues.some((msg) => msg.toLowerCase().includes('stale'))).toBe(true);

    const prismaFresh = {
      selection: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'sel_1',
            code: 'HOME',
            name: 'Arsenal',
            oddsScaled: 210,
            status: 'ACTIVE',
            market: {
              id: 'mkt_1',
              eventId: 'evt_1',
              type: '1X2',
              name: 'Match Winner (1X2)',
              status: 'OPEN',
              lastOddsUpdatedAt: freshDate,
              event: {
                id: 'evt_1',
                status: 'LIVE',
                homeTeam: { name: 'Arsenal' },
                awayTeam: { name: 'Chelsea' },
              },
            },
          },
        ]),
      },
    } as unknown as PrismaService;

    const betslipFresh = new BetslipService(prismaFresh, {} as SportsSyncService);
    const resFresh = await betslipFresh.validateSelections(
      [{ eventId: 'evt_1', marketId: 'mkt_1', selectionId: 'sel_1', expectedOddsScaled: 210 }],
      1000,
    );
    expect(resFresh.valid).toBe(true);
    expect(resFresh.issues).toHaveLength(0);
  });
});
