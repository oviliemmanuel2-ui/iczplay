import { resolveDynamicMarketMetadata } from '@iczplay/shared';
import {
  BookmakerQuote,
  ISportsDataProvider,
  NormalizedCompetition,
  NormalizedEvent,
  NormalizedMarket,
  NormalizedOddsUpdate,
  NormalizedScoreUpdate,
  ProviderCapabilities,
  ProviderHealthStatus,
  ProviderRole,
  ProviderSyncResult,
} from './sports-provider.interface';

interface OddsApiSportMapping {
  sportKey: string;
  competition: NormalizedCompetition;
}

const THE_ODDS_API_LEAGUES: OddsApiSportMapping[] = [
  // Football
  {
    sportKey: 'soccer_epl',
    competition: {
      slug: 'english-premier-league',
      name: 'English Premier League',
      sportSlug: 'football',
      country: 'England',
      region: 'EUROPE',
      externalKey: 'soccer_epl',
      isFeatured: true,
    },
  },
  {
    sportKey: 'soccer_efl_champ',
    competition: {
      slug: 'english-championship',
      name: 'English Championship',
      sportSlug: 'football',
      country: 'England',
      region: 'EUROPE',
      externalKey: 'soccer_efl_champ',
    },
  },
  {
    sportKey: 'soccer_spain_la_liga',
    competition: {
      slug: 'la-liga',
      name: 'Spanish La Liga',
      sportSlug: 'football',
      country: 'Spain',
      region: 'EUROPE',
      externalKey: 'soccer_spain_la_liga',
      isFeatured: true,
    },
  },
  {
    sportKey: 'soccer_uefa_champs_league',
    competition: {
      slug: 'uefa-champions-league',
      name: 'UEFA Champions League',
      sportSlug: 'football',
      country: 'Europe',
      region: 'EUROPE',
      externalKey: 'soccer_uefa_champs_league',
      isFeatured: true,
    },
  },
  {
    sportKey: 'soccer_uefa_europa_league',
    competition: {
      slug: 'uefa-europa-league',
      name: 'UEFA Europa League',
      sportSlug: 'football',
      country: 'Europe',
      region: 'EUROPE',
      externalKey: 'soccer_uefa_europa_league',
    },
  },
  {
    sportKey: 'soccer_italy_serie_a',
    competition: {
      slug: 'serie-a',
      name: 'Italian Serie A',
      sportSlug: 'football',
      country: 'Italy',
      region: 'EUROPE',
      externalKey: 'soccer_italy_serie_a',
      isFeatured: true,
    },
  },
  {
    sportKey: 'soccer_germany_bundesliga',
    competition: {
      slug: 'bundesliga',
      name: 'German Bundesliga',
      sportSlug: 'football',
      country: 'Germany',
      region: 'EUROPE',
      externalKey: 'soccer_germany_bundesliga',
      isFeatured: true,
    },
  },
  {
    sportKey: 'soccer_france_ligue_one',
    competition: {
      slug: 'ligue-1',
      name: 'French Ligue 1',
      sportSlug: 'football',
      country: 'France',
      region: 'EUROPE',
      externalKey: 'soccer_france_ligue_one',
    },
  },
  {
    sportKey: 'soccer_portugal_primeira_liga',
    competition: {
      slug: 'primeira-liga',
      name: 'Portuguese Primeira Liga',
      sportSlug: 'football',
      country: 'Portugal',
      region: 'EUROPE',
      externalKey: 'soccer_portugal_primeira_liga',
    },
  },
  {
    sportKey: 'soccer_usa_mls',
    competition: {
      slug: 'mls',
      name: 'MLS',
      sportSlug: 'football',
      country: 'United States',
      region: 'NORTH_AMERICA',
      externalKey: 'soccer_usa_mls',
    },
  },
  {
    sportKey: 'soccer_brazil_campeonato',
    competition: {
      slug: 'brazil-serie-a',
      name: 'Brazilian Serie A',
      sportSlug: 'football',
      country: 'Brazil',
      region: 'SOUTH_AMERICA',
      externalKey: 'soccer_brazil_campeonato',
    },
  },
  {
    sportKey: 'soccer_argentina_primera_division',
    competition: {
      slug: 'argentina-primera-division',
      name: 'Argentine Primera División',
      sportSlug: 'football',
      country: 'Argentina',
      region: 'SOUTH_AMERICA',
      externalKey: 'soccer_argentina_primera_division',
    },
  },
  // Basketball
  {
    sportKey: 'basketball_nba',
    competition: {
      slug: 'nba',
      name: 'NBA',
      sportSlug: 'basketball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'basketball_nba',
      isFeatured: true,
    },
  },
  {
    sportKey: 'basketball_wnba',
    competition: {
      slug: 'wnba',
      name: 'WNBA',
      sportSlug: 'basketball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'basketball_wnba',
    },
  },
  {
    sportKey: 'basketball_euroleague',
    competition: {
      slug: 'euroleague',
      name: 'EuroLeague',
      sportSlug: 'basketball',
      country: 'Europe',
      region: 'EUROPE',
      externalKey: 'basketball_euroleague',
      isFeatured: true,
    },
  },
  // Cricket, Rugby, Baseball, Ice Hockey, American Football, Boxing, MMA
  {
    sportKey: 'cricket_international_t20',
    competition: {
      slug: 'icc-t20-international',
      name: 'International Cricket T20',
      sportSlug: 'cricket',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'cricket_international_t20',
    },
  },
  {
    sportKey: 'rugbyunion_six_nations',
    competition: {
      slug: 'rugby-six-nations',
      name: 'Rugby Union Internationals',
      sportSlug: 'rugby',
      country: 'International',
      region: 'EUROPE',
      externalKey: 'rugbyunion_six_nations',
    },
  },
  {
    sportKey: 'baseball_mlb',
    competition: {
      slug: 'mlb',
      name: 'MLB',
      sportSlug: 'baseball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'baseball_mlb',
    },
  },
  {
    sportKey: 'icehockey_nhl',
    competition: {
      slug: 'nhl',
      name: 'NHL',
      sportSlug: 'ice-hockey',
      country: 'USA / Canada',
      region: 'NORTH_AMERICA',
      externalKey: 'icehockey_nhl',
    },
  },
  {
    sportKey: 'americanfootball_nfl',
    competition: {
      slug: 'nfl',
      name: 'NFL',
      sportSlug: 'american-football',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'americanfootball_nfl',
      isFeatured: true,
    },
  },
  {
    sportKey: 'mma_mixed_martial_arts',
    competition: {
      slug: 'ufc-mma',
      name: 'UFC / International MMA',
      sportSlug: 'mma',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'mma_mixed_martial_arts',
    },
  },
  {
    sportKey: 'boxing_boxing',
    competition: {
      slug: 'world-boxing',
      name: 'World Boxing Championship',
      sportSlug: 'boxing',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'boxing_boxing',
    },
  },
];

interface OddsApiBookmakerOutcome {
  name: string;
  price: number;
  point?: number;
  description?: string;
}

interface OddsApiBookmakerMarket {
  key: string;
  outcomes?: OddsApiBookmakerOutcome[];
}

interface OddsApiEventItem {
  id: string;
  sport_key: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers?: Array<{
    key?: string;
    markets?: OddsApiBookmakerMarket[];
  }>;
}

interface OddsApiScoreItem {
  id: string;
  completed?: boolean;
  scores?: Array<{ name: string; score: string }>;
}

interface OddsApiSportListItem {
  key: string;
  group: string;
  title: string;
  active: boolean;
}

function toOddsScaled(decimalPrice: number): number {
  if (!Number.isFinite(decimalPrice) || decimalPrice < 1.01) return 101;
  return Math.max(101, Math.round(decimalPrice * 100));
}

function inferTennisRegion(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('australian')) return 'OCEANIA';
  if (t.includes('us open') || t.includes('indian wells') || t.includes('miami')) return 'NORTH_AMERICA';
  if (t.includes('wimbledon') || t.includes('french open') || t.includes('roland garros')) return 'EUROPE';
  return 'GLOBAL';
}

export class DemoSportsFeedAdapter implements ISportsDataProvider {
  readonly code = 'ICZPLAY_DEMO_FEED';
  readonly name = 'ICZPLAY Local Simulation Adapter (Non-Production Only)';
  readonly priority = 999;
  readonly role: ProviderRole = 'FALLBACK';

  getCapabilities(): ProviderCapabilities {
    return {
      priority: this.priority,
      role: this.role,
      supportsWebSocket: false,
      transport: 'REST_POLLING',
      supportsPreMatch: false,
      supportsLiveOdds: false,
      supportsPlayerProps: false,
      supportsAlternativeLines: false,
      supportsCornersCards: false,
      supportsHistoricalOdds: false,
      realMoneyAuthorized: false,
      requiredEnvVars: [],
      documentationUrl: '',
      commercialModel: 'Disabled in production',
    };
  }

  isConfigured(): boolean {
    return false;
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    return {
      providerCode: this.code,
      name: this.name,
      configured: false,
      ok: false,
      message: 'Simulated feeds are disabled in international production mode.',
    };
  }

  async fetchFixturesAndOdds(): Promise<ProviderSyncResult> {
    return {
      providerCode: this.code,
      events: [],
      scores: [],
      error: 'Simulated feeds disabled',
      latencyMs: 0,
    };
  }

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    return [];
  }
}

const THE_ODDS_API_EXTENDED_MARKETS_BY_SPORT: Record<string, string[]> = {
  football: [
    'h2h',
    'totals',
    'spreads',
    'btts',
    'draw_no_bet',
    'double_chance',
    'alternate_totals',
    'alternate_spreads',
    'team_totals',
    'h2h_h1',
    'totals_h1',
    'spreads_h1',
    'alternate_totals_corners',
    'player_goal_scorer_anytime',
    'player_goal_scorer_first',
    'player_shots_on_target',
    'player_assists',
  ],
  basketball: [
    'h2h',
    'spreads',
    'totals',
    'alternate_spreads',
    'alternate_totals',
    'team_totals',
    'h2h_h1',
    'h2h_q1',
    'totals_q1',
    'player_points',
    'player_rebounds',
    'player_assists',
    'player_threes',
    'player_points_rebounds_assists',
  ],
  'american-football': [
    'h2h',
    'spreads',
    'totals',
    'alternate_spreads',
    'alternate_totals',
    'team_totals',
    'h2h_h1',
    'h2h_q1',
    'player_pass_yds',
    'player_rush_yds',
    'player_reception_yds',
    'player_anytime_td',
  ],
  'ice-hockey': [
    'h2h',
    'spreads',
    'totals',
    'alternate_spreads',
    'alternate_totals',
    'team_totals',
    'h2h_p1',
    'totals_p1',
    'player_points',
    'player_shots_on_goal',
  ],
  baseball: [
    'h2h',
    'spreads',
    'totals',
    'alternate_spreads',
    'alternate_totals',
    'team_totals',
    'h2h_1st_5_innings',
    'totals_1st_5_innings',
  ],
};

export class TheOddsApiAdapter implements ISportsDataProvider {
  readonly code = 'THE_ODDS_API';
  readonly name = 'The Odds API v4 (Global Bookmakers, Props & Historical)';
  readonly priority = 3;
  readonly role: ProviderRole = 'AGGREGATOR';
  private readonly eventSportKeyMap = new Map<string, string>();
  lastRateLimitRemaining?: number;
  lastRateLimitUsed?: number;

  getCapabilities(): ProviderCapabilities {
    return {
      priority: this.priority,
      role: this.role,
      supportsWebSocket: false,
      transport: 'REST_POLLING',
      supportsPreMatch: true,
      supportsLiveOdds: true,
      supportsPlayerProps: true,
      supportsAlternativeLines: true,
      supportsCornersCards: true,
      supportsHistoricalOdds: true,
      realMoneyAuthorized: false,
      requiredEnvVars: ['THE_ODDS_API_KEY', 'THE_ODDS_API_EXTENDED_MARKETS'],
      documentationUrl: 'https://the-odds-api.com/liveapi/guides/v4/',
      commercialModel: 'Usage credit API plans (per-event props, EU/UK/US/AU bookmakers, historical snapshots)',
    };
  }

  private captureRateHeaders(res: Response) {
    const rem = Number(res.headers.get('x-requests-remaining'));
    const used = Number(res.headers.get('x-requests-used'));
    if (Number.isFinite(rem)) this.lastRateLimitRemaining = rem;
    if (Number.isFinite(used)) this.lastRateLimitUsed = used;
  }

  private getApiKey(): string {
    return (process.env.THE_ODDS_API_KEY || '').trim();
  }

  isConfigured(): boolean {
    return this.getApiKey().length > 0;
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: false,
        ok: false,
        message: 'THE_ODDS_API_KEY is not configured on backend.',
      };
    }

    const startedAt = Date.now();
    try {
      const res = await fetch(
        `https://api.the-odds-api.com/v4/sports/?apiKey=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(10000) },
      );
      this.captureRateHeaders(res);
      const latencyMs = Date.now() - startedAt;
      if (!res.ok) {
        return {
          providerCode: this.code,
          name: this.name,
          configured: true,
          ok: false,
          httpStatus: res.status,
          latencyMs,
          rateLimitRemaining: this.lastRateLimitRemaining,
          rateLimitUsed: this.lastRateLimitUsed,
          message: `Provider HTTP ${res.status}`,
        };
      }
      const list = (await res.json()) as OddsApiSportListItem[];
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: true,
        httpStatus: res.status,
        latencyMs,
        rateLimitRemaining: this.lastRateLimitRemaining,
        rateLimitUsed: this.lastRateLimitUsed,
        message: `Connected (${list.filter((s) => s.active).length} active feeds)`,
      };
    } catch (err) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: err instanceof Error ? err.message : 'Network error connecting to The Odds API',
      };
    }
  }

  private async resolveMappings(sportSlug?: string): Promise<OddsApiSportMapping[]> {
    const base = sportSlug
      ? THE_ODDS_API_LEAGUES.filter((m) => m.competition.sportSlug === sportSlug)
      : [...THE_ODDS_API_LEAGUES];

    const seenKeys = new Set(base.map((m) => m.sportKey));
    const apiKey = this.getApiKey();
    if (!apiKey) return base;

    try {
      const res = await fetch(
        `https://api.the-odds-api.com/v4/sports/?apiKey=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(8000) },
      );
      if (res.ok) {
        const items = (await res.json()) as OddsApiSportListItem[];
        for (const s of items) {
          if (!s.active || seenKeys.has(s.key)) continue;

          let inferredSport: string | null = null;
          if (s.key.startsWith('tennis_atp') || s.key.startsWith('tennis_wta')) {
            inferredSport = 'tennis';
          } else if (s.key.startsWith('golf_')) {
            inferredSport = 'golf';
          } else if (s.key.startsWith('aussierules_')) {
            inferredSport = 'aussie-rules';
          } else if (s.key.startsWith('lacrosse_')) {
            inferredSport = 'lacrosse';
          } else if (s.key.startsWith('rugbyleague_')) {
            inferredSport = 'rugby';
          } else if (s.key.startsWith('cricket_') && !seenKeys.has(s.key)) {
            inferredSport = 'cricket';
          }

          if (!inferredSport) continue;
          if (sportSlug && inferredSport !== sportSlug) continue;

          seenKeys.add(s.key);
          base.push({
            sportKey: s.key,
            competition: {
              slug: s.key.replace(/_/g, '-'),
              name: s.title,
              sportSlug: inferredSport,
              country: 'International',
              region: inferredSport === 'tennis' ? inferTennisRegion(s.title) : 'GLOBAL',
              externalKey: s.key,
              isFeatured: inferredSport === 'tennis' || inferredSport === 'golf',
            },
          });
        }
      }
    } catch {
      // Graceful skip if dynamic sports discovery fails
    }

    return base;
  }

  private parseOddsApiItemMarkets(
    item: OddsApiEventItem,
    sportSlug: string,
  ): NormalizedMarket[] {
    const markets: NormalizedMarket[] = [];
    const marketsByKey = new Map<string, NormalizedMarket>();
    const syncedIso = new Date().toISOString();

    for (const bookmaker of item.bookmakers || []) {
      const bookmakerName = bookmaker.key || 'bookmaker';
      for (const bm of bookmaker.markets || []) {
        const outcomes = bm.outcomes || [];
        if (outcomes.length === 0) continue;

        const resolved = resolveDynamicMarketMetadata(bm.key, bm.key, sportSlug);

        const groups = new Map<string, OddsApiBookmakerOutcome[]>();
        for (const o of outcomes) {
          const linePart = o.point !== undefined ? String(o.point) : '';
          const descPart = o.description ? String(o.description) : '';
          const groupKey = `${linePart}|${descPart}`;
          const arr = groups.get(groupKey) || [];
          arr.push(o);
          groups.set(groupKey, arr);
        }

        for (const [groupKey, groupOutcomes] of groups.entries()) {
          const [lineRaw, descRaw] = groupKey.split('|');
          const line = lineRaw || undefined;
          const dedupKey = `${resolved.marketType}|${line || ''}|${descRaw || ''}`;

          const marketLabel = descRaw
            ? `${resolved.label}: ${descRaw}${line ? ` (${line})` : ''}`
            : line
              ? `${resolved.label} (${line})`
              : resolved.label;

          const existingMarket = marketsByKey.get(dedupKey);
          if (!existingMarket) {
            const newMarket: NormalizedMarket = {
              type: resolved.marketType,
              category: resolved.category,
              name: marketLabel,
              line: line ?? null,
              isMain: markets.length === 0 && (bm.key === 'h2h' || bm.key === 'h2h_3_way'),
              providerMarketKey: bm.key,
              providerMarketId: `theodds:${item.id}:${bm.key}:${line || 'base'}:${descRaw || 'std'}`,
              selections: groupOutcomes.map((o, idx) => {
                const baseName = o.description ? `${o.description} — ${o.name}` : o.name;
                const code =
                  o.name === item.home_team
                    ? line ? `HOME_${line}` : 'HOME'
                    : o.name === item.away_team
                      ? line ? `AWAY_${line}` : 'AWAY'
                      : o.name.toLowerCase() === 'draw'
                        ? 'DRAW'
                        : line && /^(over|under)$/i.test(o.name.trim())
                          ? `${o.name.trim().toUpperCase()}_${line}`
                          : `${o.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 24)}_${idx}`;
                const oddsScaled = toOddsScaled(o.price);
                return {
                  code,
                  name: o.point !== undefined && !descRaw ? `${baseName} (${o.point})` : baseName,
                  oddsScaled,
                  providerSelectionId: `theodds:${item.id}:${bm.key}:${code}`,
                  bookmakerQuotes: [
                    {
                      providerCode: this.code,
                      bookmaker: bookmakerName,
                      oddsScaled,
                      updatedAt: syncedIso,
                    },
                  ],
                };
              }),
            };
            marketsByKey.set(dedupKey, newMarket);
            markets.push(newMarket);
          } else {
            for (const o of groupOutcomes) {
              const code =
                o.name === item.home_team
                  ? line ? `HOME_${line}` : 'HOME'
                  : o.name === item.away_team
                    ? line ? `AWAY_${line}` : 'AWAY'
                    : o.name.toLowerCase() === 'draw'
                      ? 'DRAW'
                      : line && /^(over|under)$/i.test(o.name.trim())
                        ? `${o.name.trim().toUpperCase()}_${line}`
                        : o.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 24);
              const targetSel = existingMarket.selections.find((s) => s.code.startsWith(code));
              if (targetSel) {
                const quote: BookmakerQuote = {
                  providerCode: this.code,
                  bookmaker: bookmakerName,
                  oddsScaled: toOddsScaled(o.price),
                  updatedAt: syncedIso,
                };
                targetSel.bookmakerQuotes = [...(targetSel.bookmakerQuotes || []), quote];
              }
            }
          }
        }
      }
    }

    return markets;
  }

  /**
   * Documented per-event extended markets & player props discovery:
   * 1) GET /v4/sports/{sportKey}/events/{eventId}/markets
   * 2) GET /v4/sports/{sportKey}/events/{eventId}/odds
   */
  async fetchEventExtendedMarkets(externalRef: string, sportSlug: string): Promise<NormalizedMarket[]> {
    const apiKey = this.getApiKey();
    if (!apiKey || !externalRef.startsWith('theodds:')) return [];
    const eventId = externalRef.slice('theodds:'.length);
    const sportKey = this.eventSportKeyMap.get(externalRef);
    if (!sportKey) return [];

    try {
      const mktListRes = await fetch(
        `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(sportKey)}/events/${encodeURIComponent(eventId)}/markets?regions=eu,uk,us&apiKey=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(8000) },
      );
      this.captureRateHeaders(mktListRes);

      let discoveredKeys: string[] = [];
      if (mktListRes.ok) {
        const mktPayload = (await mktListRes.json()) as {
          bookmakers?: Array<{ markets?: Array<{ key?: string }> }>;
        };
        const keySet = new Set<string>();
        for (const bk of mktPayload.bookmakers || []) {
          for (const mk of bk.markets || []) {
            if (mk.key) keySet.add(mk.key);
          }
        }
        discoveredKeys = Array.from(keySet);
      }

      if (discoveredKeys.length === 0) {
        discoveredKeys = THE_ODDS_API_EXTENDED_MARKETS_BY_SPORT[sportSlug] || [
          'h2h',
          'totals',
          'spreads',
          'alternate_totals',
          'alternate_spreads',
        ];
      }

      const extRes = await fetch(
        `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(sportKey)}/events/${encodeURIComponent(eventId)}/odds?regions=eu,uk,us&markets=${encodeURIComponent(discoveredKeys.slice(0, 25).join(','))}&oddsFormat=decimal&apiKey=${encodeURIComponent(apiKey)}`,
        { signal: AbortSignal.timeout(10000) },
      );
      this.captureRateHeaders(extRes);
      if (!extRes.ok) return [];

      const eventPayload = (await extRes.json()) as OddsApiEventItem;
      return this.parseOddsApiItemMarkets(eventPayload, sportSlug);
    } catch {
      return [];
    }
  }

  async fetchHistoricalOdds(sportKey: string, isoTimestamp: string) {
    const apiKey = this.getApiKey();
    if (!apiKey) return null;
    try {
      const res = await fetch(
        `https://api.the-odds-api.com/v4/historical/sports/${encodeURIComponent(sportKey)}/odds?apiKey=${encodeURIComponent(apiKey)}&regions=eu,uk,us&markets=h2h,totals,spreads&oddsFormat=decimal&date=${encodeURIComponent(isoTimestamp)}`,
        { signal: AbortSignal.timeout(10000) },
      );
      this.captureRateHeaders(res);
      if (!res.ok) return null;
      return (await res.json()) as unknown;
    } catch {
      return null;
    }
  }

  async fetchFixturesAndOdds(sportSlug?: string): Promise<ProviderSyncResult> {
    const apiKey = this.getApiKey();
    const startedAt = Date.now();
    if (!apiKey) {
      return {
        providerCode: this.code,
        events: [],
        scores: [],
        error: 'THE_ODDS_API_KEY not configured',
        latencyMs: 0,
      };
    }

    const mappings = await this.resolveMappings(sportSlug);
    const events: NormalizedEvent[] = [];
    const scores: NormalizedScoreUpdate[] = [];
    let lastHttpStatus: number | undefined;
    let firstError: string | undefined;

    for (const mapping of mappings) {
      try {
        const oddsRes = await fetch(
          `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(mapping.sportKey)}/odds/?apiKey=${encodeURIComponent(apiKey)}&regions=eu,uk,us&markets=h2h,totals,spreads&oddsFormat=decimal`,
          { signal: AbortSignal.timeout(10000) },
        );
        this.captureRateHeaders(oddsRes);
        lastHttpStatus = oddsRes.status;
        if (oddsRes.status === 404 || oddsRes.status === 422) {
          continue; // Off-season or inactive competition key
        }
        if (!oddsRes.ok) {
          firstError = firstError || `Odds API HTTP ${oddsRes.status} on ${mapping.sportKey}`;
          continue;
        }

        const oddsItems = (await oddsRes.json()) as OddsApiEventItem[];
        const scoreMap = new Map<string, OddsApiScoreItem>();

        try {
          const scoreRes = await fetch(
            `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(mapping.sportKey)}/scores/?apiKey=${encodeURIComponent(apiKey)}&daysFrom=1`,
            { signal: AbortSignal.timeout(8000) },
          );
          this.captureRateHeaders(scoreRes);
          if (scoreRes.ok) {
            const scoreItems = (await scoreRes.json()) as OddsApiScoreItem[];
            for (const s of scoreItems) scoreMap.set(s.id, s);
          }
        } catch {
          // Live scores optional if endpoint returns unavailable
        }

        const nowMs = Date.now();
        for (const item of oddsItems) {
          const extRef = `theodds:${item.id}`;
          this.eventSportKeyMap.set(extRef, mapping.sportKey);

          const kickoff = new Date(item.commence_time);
          const sc = scoreMap.get(item.id);
          const homeScore = Number(
            sc?.scores?.find((x) => x.name === item.home_team)?.score ?? 0,
          );
          const awayScore = Number(
            sc?.scores?.find((x) => x.name === item.away_team)?.score ?? 0,
          );

          const status: NormalizedEvent['status'] = sc?.completed
            ? 'FINISHED'
            : sc?.scores && kickoff.getTime() <= nowMs
              ? 'LIVE'
              : 'UPCOMING';

          if (sc) {
            scores.push({
              externalRef: extRef,
              providerCode: this.code,
              status,
              homeScore: Number.isFinite(homeScore) ? homeScore : 0,
              awayScore: Number.isFinite(awayScore) ? awayScore : 0,
            });
          }

          const markets = this.parseOddsApiItemMarkets(item, mapping.competition.sportSlug);
          if (markets.length === 0) continue;

          events.push({
            externalRef: extRef,
            providerCode: this.code,
            sportSlug: mapping.competition.sportSlug,
            competition: mapping.competition,
            homeTeamName: item.home_team,
            awayTeamName: item.away_team,
            startTime: kickoff,
            status,
            homeScore: Number.isFinite(homeScore) ? homeScore : 0,
            awayScore: Number.isFinite(awayScore) ? awayScore : 0,
            isFeatured: Boolean(mapping.competition.isFeatured),
            rawPayload: item,
            markets,
          });
        }
      } catch (err) {
        firstError = firstError || (err instanceof Error ? err.message : 'Sync request error');
      }
    }

    return {
      providerCode: this.code,
      events,
      scores,
      error: firstError,
      httpStatus: lastHttpStatus,
      rateLimitRemaining: this.lastRateLimitRemaining,
      rateLimitUsed: this.lastRateLimitUsed,
      latencyMs: Date.now() - startedAt,
    };
  }

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    const res = await this.fetchFixturesAndOdds();
    const updates: NormalizedOddsUpdate[] = [];
    for (const evt of res.events) {
      for (const m of evt.markets) {
        for (const s of m.selections) {
          updates.push({
            eventExternalRef: evt.externalRef,
            marketType: m.type,
            selectionCode: s.code,
            newOddsScaled: s.oddsScaled,
            providerRef: this.code,
          });
        }
      }
    }
    return updates;
  }
}

interface ApiSportsFixtureItem {
  fixture: {
    id: number;
    date: string;
    status: { short: string; elapsed: number | null };
  };
  league: {
    id: number;
    name: string;
    country: string;
  };
  teams: {
    home: { name: string };
    away: { name: string };
  };
  goals: {
    home: number | null;
    away: number | null;
  };
}

const API_SPORTS_LEAGUE_REGION: Record<string, string> = {
  England: 'EUROPE',
  Spain: 'EUROPE',
  Italy: 'EUROPE',
  Germany: 'EUROPE',
  France: 'EUROPE',
  Portugal: 'EUROPE',
  World: 'GLOBAL',
  Nigeria: 'AFRICA',
  USA: 'NORTH_AMERICA',
  Brazil: 'SOUTH_AMERICA',
  Argentina: 'SOUTH_AMERICA',
};

function mapApiSportsStatus(shortStatus: string): {
  status: NormalizedEvent['status'];
  period: string | null;
} {
  const s = shortStatus.toUpperCase();
  if (['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE'].includes(s)) {
    return { status: 'LIVE', period: s };
  }
  if (['FT', 'AET', 'PEN'].includes(s)) {
    return { status: 'FINISHED', period: s };
  }
  if (['PST'].includes(s)) {
    return { status: 'POSTPONED', period: null };
  }
  if (['CANC'].includes(s)) {
    return { status: 'CANCELLED', period: null };
  }
  if (['ABD', 'SUSP', 'INT'].includes(s)) {
    return { status: 'ABANDONED', period: s };
  }
  return { status: 'UPCOMING', period: null };
}

export class ApiSportsAdapter implements ISportsDataProvider {
  readonly code = 'API_SPORTS';
  readonly name = 'API-Sports (Live Football Fixtures, Scores & NPFL Coverage)';
  readonly priority = 4;
  readonly role: ProviderRole = 'SUPPLEMENTAL';

  getCapabilities(): ProviderCapabilities {
    return {
      priority: this.priority,
      role: this.role,
      supportsWebSocket: false,
      transport: 'REST_POLLING',
      supportsPreMatch: true,
      supportsLiveOdds: false,
      supportsPlayerProps: true,
      supportsAlternativeLines: true,
      supportsCornersCards: true,
      supportsHistoricalOdds: false,
      realMoneyAuthorized: false,
      requiredEnvVars: ['API_SPORTS_KEY'],
      documentationUrl: 'https://www.api-sports.io/documentation/football/v3',
      commercialModel: 'Subscription tier REST API (Deep global football fixtures, clocks, pre-match bookmaker odds)',
    };
  }

  private getApiKey(): string {
    return (process.env.API_SPORTS_KEY || '').trim();
  }

  isConfigured(): boolean {
    return this.getApiKey().length > 0;
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: false,
        ok: false,
        message: 'API_SPORTS_KEY is not configured on backend.',
      };
    }

    const startedAt = Date.now();
    try {
      const res = await fetch('https://v3.football.api-sports.io/status', {
        headers: { 'x-apisports-key': apiKey },
        signal: AbortSignal.timeout(10000),
      });
      const latencyMs = Date.now() - startedAt;
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: res.ok,
        httpStatus: res.status,
        latencyMs,
        message: res.ok ? 'Connected to API-Sports Football v3' : `API-Sports HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: err instanceof Error ? err.message : 'Network error connecting to API-Sports',
      };
    }
  }

  async fetchFixturesAndOdds(sportSlug?: string): Promise<ProviderSyncResult> {
    const apiKey = this.getApiKey();
    const startedAt = Date.now();
    if (!apiKey || (sportSlug && sportSlug !== 'football')) {
      return {
        providerCode: this.code,
        events: [],
        scores: [],
        error: !apiKey ? 'API_SPORTS_KEY not configured' : undefined,
        latencyMs: 0,
      };
    }

    const events: NormalizedEvent[] = [];
    const scores: NormalizedScoreUpdate[] = [];
    try {
      const today = new Date().toISOString().slice(0, 10);
      const urls = [
        'https://v3.football.api-sports.io/fixtures?live=all',
        `https://v3.football.api-sports.io/fixtures?date=${today}`,
      ];

      let lastStatus: number | undefined;
      const seenIds = new Set<number>();

      const oddsByFixtureId = new Map<number, NormalizedMarket[]>();
      try {
        const oddsRes = await fetch(
          `https://v3.football.api-sports.io/odds?date=${today}`,
          {
            headers: { 'x-apisports-key': apiKey },
            signal: AbortSignal.timeout(10000),
          },
        );
        if (oddsRes.ok) {
          const oddsPayload = (await oddsRes.json()) as {
            response?: Array<{
              fixture?: { id?: number };
              bookmakers?: Array<{
                bets?: Array<{
                  id?: number;
                  name?: string;
                  values?: Array<{ value?: string; odd?: string }>;
                }>;
              }>;
            }>;
          };
          for (const entry of oddsPayload.response || []) {
            const fid = entry.fixture?.id;
            if (!fid) continue;
            const bm = entry.bookmakers?.[0];
            if (!bm?.bets) continue;

            const fixtureMarkets: NormalizedMarket[] = [];
            for (const bet of bm.bets) {
              const rawName = (bet.name || '').trim();
              if (!rawName || !bet.values || bet.values.length === 0) continue;
              const rawKey = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
              const meta = resolveDynamicMarketMetadata(rawKey, rawName, 'football');

              const selections = bet.values
                .map((v, idx) => {
                  const dec = Number(v.odd);
                  if (!Number.isFinite(dec) || dec < 1.01) return null;
                  const valStr = String(v.value || `Option_${idx}`).trim();
                  const code = valStr.toUpperCase().replace(/[^A-Z0-9.+_-]+/g, '_').slice(0, 28);
                  return {
                    code,
                    name: valStr,
                    oddsScaled: toOddsScaled(dec),
                    providerSelectionId: `apisports:${fid}:${bet.id ?? rawKey}:${code}`,
                  };
                })
                .filter((x): x is NonNullable<typeof x> => x !== null);

              if (selections.length === 0) continue;
              fixtureMarkets.push({
                type: meta.marketType,
                category: meta.category,
                name: rawName,
                isMain: fixtureMarkets.length === 0 && meta.marketType === '1X2',
                providerMarketKey: rawKey,
                providerMarketId: `apisports:${fid}:${bet.id ?? rawKey}`,
                selections,
              });
            }
            if (fixtureMarkets.length > 0) {
              oddsByFixtureId.set(fid, fixtureMarkets);
            }
          }
        }
      } catch {
        // Pre-match extended odds fetch is best-effort alongside fixture feed
      }

      for (const url of urls) {
        const res = await fetch(url, {
          headers: { 'x-apisports-key': apiKey },
          signal: AbortSignal.timeout(10000),
        });
        lastStatus = res.status;
        if (!res.ok) continue;

        const payload = (await res.json()) as { response?: ApiSportsFixtureItem[] };
        for (const item of payload.response || []) {
          if (seenIds.has(item.fixture.id)) continue;
          seenIds.add(item.fixture.id);

          const mapped = mapApiSportsStatus(item.fixture.status.short);
          const slugBase = item.league.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

          const compSlug = `${item.league.country.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${slugBase}`;
          const extRef = `apisports:${item.fixture.id}`;
          const homeScore = item.goals.home ?? 0;
          const awayScore = item.goals.away ?? 0;

          scores.push({
            externalRef: extRef,
            providerCode: this.code,
            status: mapped.status,
            homeScore,
            awayScore,
            matchMinute: item.fixture.status.elapsed,
            period: mapped.period,
          });

          events.push({
            externalRef: extRef,
            providerCode: this.code,
            sportSlug: 'football',
            competition: {
              slug: compSlug,
              name: item.league.name,
              sportSlug: 'football',
              country: item.league.country,
              region: API_SPORTS_LEAGUE_REGION[item.league.country] || 'GLOBAL',
              externalKey: `apisports:league:${item.league.id}`,
            },
            homeTeamName: item.teams.home.name,
            awayTeamName: item.teams.away.name,
            startTime: new Date(item.fixture.date),
            status: mapped.status,
            homeScore,
            awayScore,
            matchMinute: item.fixture.status.elapsed,
            period: mapped.period,
            markets: oddsByFixtureId.get(item.fixture.id) || [],
          });
        }
      }

      return {
        providerCode: this.code,
        events,
        scores,
        httpStatus: lastStatus,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      return {
        providerCode: this.code,
        events,
        scores,
        error: err instanceof Error ? err.message : 'API-Sports network failure',
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    return [];
  }
}

interface EspnLeagueMapping {
  path: string;
  competition: NormalizedCompetition;
  isTennis?: boolean;
  fetchTomorrowIfEmpty?: boolean;
}

const ESPN_LEAGUES: EspnLeagueMapping[] = [
  // Football
  {
    path: 'soccer/eng.1',
    competition: {
      slug: 'english-premier-league',
      name: 'English Premier League',
      sportSlug: 'football',
      country: 'England',
      region: 'EUROPE',
      externalKey: 'espn:soccer:eng.1',
      isFeatured: true,
    },
  },
  {
    path: 'soccer/eng.2',
    competition: {
      slug: 'english-championship',
      name: 'English Championship',
      sportSlug: 'football',
      country: 'England',
      region: 'EUROPE',
      externalKey: 'espn:soccer:eng.2',
    },
  },
  {
    path: 'soccer/esp.1',
    competition: {
      slug: 'la-liga',
      name: 'Spanish La Liga',
      sportSlug: 'football',
      country: 'Spain',
      region: 'EUROPE',
      externalKey: 'espn:soccer:esp.1',
      isFeatured: true,
    },
  },
  {
    path: 'soccer/uefa.champions',
    competition: {
      slug: 'uefa-champions-league',
      name: 'UEFA Champions League',
      sportSlug: 'football',
      country: 'Europe',
      region: 'EUROPE',
      externalKey: 'espn:soccer:uefa.champions',
      isFeatured: true,
    },
  },
  {
    path: 'soccer/uefa.europa',
    competition: {
      slug: 'uefa-europa-league',
      name: 'UEFA Europa League',
      sportSlug: 'football',
      country: 'Europe',
      region: 'EUROPE',
      externalKey: 'espn:soccer:uefa.europa',
    },
  },
  {
    path: 'soccer/ita.1',
    competition: {
      slug: 'serie-a',
      name: 'Italian Serie A',
      sportSlug: 'football',
      country: 'Italy',
      region: 'EUROPE',
      externalKey: 'espn:soccer:ita.1',
      isFeatured: true,
    },
  },
  {
    path: 'soccer/ger.1',
    competition: {
      slug: 'bundesliga',
      name: 'German Bundesliga',
      sportSlug: 'football',
      country: 'Germany',
      region: 'EUROPE',
      externalKey: 'espn:soccer:ger.1',
      isFeatured: true,
    },
  },
  {
    path: 'soccer/fra.1',
    competition: {
      slug: 'ligue-1',
      name: 'French Ligue 1',
      sportSlug: 'football',
      country: 'France',
      region: 'EUROPE',
      externalKey: 'espn:soccer:fra.1',
    },
  },
  {
    path: 'soccer/por.1',
    competition: {
      slug: 'primeira-liga',
      name: 'Portuguese Primeira Liga',
      sportSlug: 'football',
      country: 'Portugal',
      region: 'EUROPE',
      externalKey: 'espn:soccer:por.1',
    },
  },
  {
    path: 'soccer/usa.1',
    competition: {
      slug: 'mls',
      name: 'MLS',
      sportSlug: 'football',
      country: 'United States',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:soccer:usa.1',
    },
  },
  {
    path: 'soccer/bra.1',
    competition: {
      slug: 'brazil-serie-a',
      name: 'Brazilian Serie A',
      sportSlug: 'football',
      country: 'Brazil',
      region: 'SOUTH_AMERICA',
      externalKey: 'espn:soccer:bra.1',
    },
  },
  {
    path: 'soccer/arg.1',
    competition: {
      slug: 'argentina-primera-division',
      name: 'Argentine Primera División',
      sportSlug: 'football',
      country: 'Argentina',
      region: 'SOUTH_AMERICA',
      externalKey: 'espn:soccer:arg.1',
    },
  },
  {
    path: 'soccer/caf.champions',
    competition: {
      slug: 'caf-champions-league',
      name: 'CAF Champions League',
      sportSlug: 'football',
      country: 'Africa',
      region: 'AFRICA',
      externalKey: 'espn:soccer:caf.champions',
    },
  },
  // Basketball
  {
    path: 'basketball/nba',
    fetchTomorrowIfEmpty: true,
    competition: {
      slug: 'nba',
      name: 'NBA',
      sportSlug: 'basketball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:basketball:nba',
      isFeatured: true,
    },
  },
  {
    path: 'basketball/wnba',
    competition: {
      slug: 'wnba',
      name: 'WNBA',
      sportSlug: 'basketball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:basketball:wnba',
    },
  },
  {
    path: 'basketball/mens-college-basketball',
    competition: {
      slug: 'ncaa-basketball',
      name: 'NCAA Basketball',
      sportSlug: 'basketball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:basketball:ncaa',
    },
  },
  // Tennis
  {
    path: 'tennis/atp',
    isTennis: true,
    competition: {
      slug: 'atp-tour',
      name: 'ATP Tour',
      sportSlug: 'tennis',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'espn:tennis:atp',
      isFeatured: true,
    },
  },
  {
    path: 'tennis/wta',
    isTennis: true,
    competition: {
      slug: 'wta-tour',
      name: 'WTA Tour',
      sportSlug: 'tennis',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'espn:tennis:wta',
    },
  },
  // American Football
  {
    path: 'football/nfl',
    competition: {
      slug: 'nfl',
      name: 'NFL',
      sportSlug: 'american-football',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:football:nfl',
      isFeatured: true,
    },
  },
  // Baseball
  {
    path: 'baseball/mlb',
    fetchTomorrowIfEmpty: true,
    competition: {
      slug: 'mlb',
      name: 'MLB',
      sportSlug: 'baseball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:baseball:mlb',
    },
  },
  // Ice Hockey
  {
    path: 'hockey/nhl',
    fetchTomorrowIfEmpty: true,
    competition: {
      slug: 'nhl',
      name: 'NHL',
      sportSlug: 'ice-hockey',
      country: 'USA / Canada',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:hockey:nhl',
      isFeatured: true,
    },
  },
  // Volleyball
  {
    path: 'volleyball/womens-college-volleyball',
    competition: {
      slug: 'ncaa-volleyball',
      name: 'NCAA Volleyball',
      sportSlug: 'volleyball',
      country: 'USA',
      region: 'NORTH_AMERICA',
      externalKey: 'espn:volleyball:ncaa',
    },
  },
  // Rugby
  {
    path: 'rugby/267979',
    competition: {
      slug: 'premiership-rugby',
      name: 'Premiership Rugby',
      sportSlug: 'rugby',
      country: 'England',
      region: 'EUROPE',
      externalKey: 'espn:rugby:267979',
    },
  },
  {
    path: 'rugby/164205',
    competition: {
      slug: 'european-rugby-champions-cup',
      name: 'Champions Cup Rugby',
      sportSlug: 'rugby',
      country: 'Europe',
      region: 'EUROPE',
      externalKey: 'espn:rugby:164205',
    },
  },
  // Cricket
  {
    path: 'cricket/8676',
    competition: {
      slug: 'international-cricket',
      name: 'International Cricket',
      sportSlug: 'cricket',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'espn:cricket:8676',
    },
  },
  // MMA
  {
    path: 'mma/ufc',
    competition: {
      slug: 'ufc',
      name: 'UFC',
      sportSlug: 'mma',
      country: 'International',
      region: 'GLOBAL',
      externalKey: 'espn:mma:ufc',
    },
  },
];

interface EspnCompetitorRaw {
  homeAway?: string;
  score?: string | number;
  team?: { displayName?: string; shortDisplayName?: string; name?: string; logo?: string };
  athlete?: { displayName?: string; shortName?: string };
  statistics?: Array<{ name?: string; displayValue?: string }>;
}

interface EspnStatusRaw {
  clock?: number;
  displayClock?: string;
  period?: number;
  type?: {
    name?: string;
    state?: string;
    completed?: boolean;
    shortDetail?: string;
    detail?: string;
  };
}

interface EspnOddsRaw {
  overUnder?: number;
  spread?: number;
  overOdds?: number | string;
  underOdds?: number | string;
  drawOdds?: { moneyLine?: number | string };
  homeTeamOdds?: { moneyLine?: number | string; spreadOdds?: number | string };
  awayTeamOdds?: { moneyLine?: number | string; spreadOdds?: number | string };
  moneyline?: {
    home?: { close?: { odds?: string | number }; open?: { odds?: string | number } };
    away?: { close?: { odds?: string | number }; open?: { odds?: string | number } };
    draw?: { close?: { odds?: string | number }; open?: { odds?: string | number } };
  };
  total?: {
    over?: { close?: { line?: string; odds?: string | number }; open?: { line?: string; odds?: string | number } };
    under?: { close?: { line?: string; odds?: string | number }; open?: { line?: string; odds?: string | number } };
  };
  pointSpread?: {
    home?: { close?: { line?: string; odds?: string | number }; open?: { line?: string; odds?: string | number } };
    away?: { close?: { line?: string; odds?: string | number }; open?: { line?: string; odds?: string | number } };
  };
}

interface EspnCompetitionRaw {
  id?: string;
  date?: string;
  status?: EspnStatusRaw;
  competitors?: EspnCompetitorRaw[];
  odds?: EspnOddsRaw[];
}

interface EspnEventRaw {
  id?: string;
  date?: string;
  name?: string;
  status?: EspnStatusRaw;
  competitions?: EspnCompetitionRaw[];
  groupings?: Array<{ competitions?: EspnCompetitionRaw[] }>;
}

export function americanOddsToDecimalScaled(raw: string | number | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim().toUpperCase();
  if (!s) return null;
  if (s === 'EVEN' || s === 'EV' || s === 'PK') return 200;

  const num = Number(s.replace(/^\+/, ''));
  if (!Number.isFinite(num) || num === 0) return null;

  const decimal = num > 0 ? num / 100 + 1 : 100 / Math.abs(num) + 1;
  const scaled = Math.round(decimal * 100);
  if (!Number.isFinite(scaled) || scaled < 101) return null;
  return Math.min(50000, scaled);
}

function mapEspnStatus(
  status?: EspnStatusRaw,
): { status: NormalizedEvent['status']; matchMinute: number | null; period: string | null } {
  const typeName = (status?.type?.name || '').toUpperCase();
  const state = (status?.type?.state || '').toLowerCase();
  const completed = Boolean(status?.type?.completed);

  let mappedStatus: NormalizedEvent['status'] = 'UPCOMING';
  if (typeName.includes('POSTPONED')) {
    mappedStatus = 'POSTPONED';
  } else if (typeName.includes('CANCEL')) {
    mappedStatus = 'CANCELLED';
  } else if (state === 'in') {
    mappedStatus = 'LIVE';
  } else if (state === 'post' || completed) {
    mappedStatus = 'FINISHED';
  }

  let matchMinute: number | null = null;
  if (mappedStatus === 'LIVE' && status?.displayClock) {
    const match = String(status.displayClock).match(/^(\d+)/);
    if (match) {
      matchMinute = Number.parseInt(match[1], 10);
    }
  }

  const period = status?.type?.shortDetail || status?.displayClock || null;
  return { status: mappedStatus, matchMinute, period };
}

function extractEspnStatsJson(
  homeComp: EspnCompetitorRaw,
  awayComp: EspnCompetitorRaw,
): string | null {
  const hStats = homeComp.statistics || [];
  const aStats = awayComp.statistics || [];
  if (hStats.length === 0 && aStats.length === 0) return null;

  const findStat = (list: Array<{ name?: string; displayValue?: string }>, key: string) => {
    const item = list.find((s) => (s.name || '').toLowerCase() === key);
    if (!item?.displayValue) return undefined;
    const n = Number.parseFloat(item.displayValue.replace('%', ''));
    return Number.isFinite(n) ? n : undefined;
  };

  const out: Record<string, number> = {};
  const possH = findStat(hStats, 'possessionpct');
  const possA = findStat(aStats, 'possessionpct');
  if (possH !== undefined && possA !== undefined) {
    out.possessionHome = possH;
    out.possessionAway = possA;
  }
  const sogH = findStat(hStats, 'shotsontarget');
  const sogA = findStat(aStats, 'shotsontarget');
  if (sogH !== undefined && sogA !== undefined) {
    out.shotsOnTargetHome = sogH;
    out.shotsOnTargetAway = sogA;
  }
  const corH = findStat(hStats, 'woncorners');
  const corA = findStat(aStats, 'woncorners');
  if (corH !== undefined && corA !== undefined) {
    out.cornersHome = corH;
    out.cornersAway = corA;
  }
  return Object.keys(out).length > 0 ? JSON.stringify(out) : null;
}

function buildEspnMarkets(
  comp: EspnCompetitionRaw,
  sportSlug: string,
  homeName: string,
  awayName: string,
  eventRef: string,
): NormalizedMarket[] {
  const oddsEntries = Array.isArray(comp.odds) ? comp.odds : [];
  if (oddsEntries.length === 0) return [];

  const markets: NormalizedMarket[] = [];
  const seenKeys = new Set<string>();

  for (const oddsEntry of oddsEntries) {
    if (!oddsEntry || typeof oddsEntry !== 'object') continue;
    const homeMl = americanOddsToDecimalScaled(
      oddsEntry.moneyline?.home?.close?.odds ??
        oddsEntry.moneyline?.home?.open?.odds ??
        oddsEntry.homeTeamOdds?.moneyLine,
    );
    const awayMl = americanOddsToDecimalScaled(
      oddsEntry.moneyline?.away?.close?.odds ??
        oddsEntry.moneyline?.away?.open?.odds ??
        oddsEntry.awayTeamOdds?.moneyLine,
    );
    const drawMl = americanOddsToDecimalScaled(
      oddsEntry.moneyline?.draw?.close?.odds ??
        oddsEntry.moneyline?.draw?.open?.odds ??
        oddsEntry.drawOdds?.moneyLine,
    );

    if (homeMl && awayMl) {
      if (sportSlug === 'football' && drawMl && !seenKeys.has('1X2|')) {
        seenKeys.add('1X2|');
        markets.push({
          type: '1X2',
          category: 'MAIN',
          name: 'Match Result (1X2)',
          isMain: true,
          providerMarketKey: 'h2h_3_way',
          providerMarketId: `${eventRef}:1X2`,
          selections: [
            { code: 'HOME', name: homeName, oddsScaled: homeMl, providerSelectionId: `${eventRef}:1X2:HOME` },
            { code: 'DRAW', name: 'Draw', oddsScaled: drawMl, providerSelectionId: `${eventRef}:1X2:DRAW` },
            { code: 'AWAY', name: awayName, oddsScaled: awayMl, providerSelectionId: `${eventRef}:1X2:AWAY` },
          ],
        });
      } else if (!seenKeys.has('MONEYLINE|') && !(sportSlug === 'football' && drawMl)) {
        seenKeys.add('MONEYLINE|');
        markets.push({
          type: 'MONEYLINE',
          category: 'MAIN',
          name: 'Match Winner',
          isMain: true,
          providerMarketKey: 'h2h',
          providerMarketId: `${eventRef}:MONEYLINE`,
          selections: [
            { code: 'HOME', name: homeName, oddsScaled: homeMl, providerSelectionId: `${eventRef}:MONEYLINE:HOME` },
            { code: 'AWAY', name: awayName, oddsScaled: awayMl, providerSelectionId: `${eventRef}:MONEYLINE:AWAY` },
          ],
        });
      }
    }

    const overOdds = americanOddsToDecimalScaled(
      oddsEntry.total?.over?.close?.odds ?? oddsEntry.total?.over?.open?.odds ?? oddsEntry.overOdds,
    );
    const underOdds = americanOddsToDecimalScaled(
      oddsEntry.total?.under?.close?.odds ?? oddsEntry.total?.under?.open?.odds ?? oddsEntry.underOdds,
    );
    const rawOverLine = oddsEntry.total?.over?.close?.line ?? oddsEntry.total?.over?.open?.line;
    const lineNum =
      rawOverLine !== undefined
        ? rawOverLine.replace(/^o/i, '')
        : oddsEntry.overUnder !== undefined
          ? String(oddsEntry.overUnder)
          : undefined;

    if (overOdds && underOdds && lineNum && !seenKeys.has(`OVER_UNDER|${lineNum}`)) {
      seenKeys.add(`OVER_UNDER|${lineNum}`);
      markets.push({
        type: 'OVER_UNDER',
        category: 'TOTALS',
        name: `Total (${lineNum})`,
        line: lineNum,
        isMain: markets.length === 0,
        providerMarketKey: 'totals',
        providerMarketId: `${eventRef}:OVER_UNDER:${lineNum}`,
        selections: [
          { code: `OVER_${lineNum}`, name: `Over ${lineNum}`, oddsScaled: overOdds, providerSelectionId: `${eventRef}:OU:${lineNum}:OVER` },
          { code: `UNDER_${lineNum}`, name: `Under ${lineNum}`, oddsScaled: underOdds, providerSelectionId: `${eventRef}:OU:${lineNum}:UNDER` },
        ],
      });
    }

    const spreadHomeOdds = americanOddsToDecimalScaled(
      oddsEntry.pointSpread?.home?.close?.odds ??
        oddsEntry.pointSpread?.home?.open?.odds ??
        oddsEntry.homeTeamOdds?.spreadOdds,
    );
    const spreadAwayOdds = americanOddsToDecimalScaled(
      oddsEntry.pointSpread?.away?.close?.odds ??
        oddsEntry.pointSpread?.away?.open?.odds ??
        oddsEntry.awayTeamOdds?.spreadOdds,
    );
    const fallbackSpreadHome =
      oddsEntry.spread !== undefined ? (oddsEntry.spread > 0 ? `+${oddsEntry.spread}` : String(oddsEntry.spread)) : undefined;
    const fallbackSpreadAway =
      oddsEntry.spread !== undefined
        ? -oddsEntry.spread > 0
          ? `+${-oddsEntry.spread}`
          : String(-oddsEntry.spread)
        : undefined;
    const spreadHomeLine =
      oddsEntry.pointSpread?.home?.close?.line ??
      oddsEntry.pointSpread?.home?.open?.line ??
      fallbackSpreadHome;
    const spreadAwayLine =
      oddsEntry.pointSpread?.away?.close?.line ??
      oddsEntry.pointSpread?.away?.open?.line ??
      fallbackSpreadAway;

    const spreadType =
      sportSlug === 'baseball'
        ? 'RUN_LINE'
        : sportSlug === 'ice-hockey'
          ? 'PUCK_LINE'
          : sportSlug === 'basketball' || sportSlug === 'american-football'
            ? 'POINT_SPREAD'
            : 'HANDICAP';

    if (
      spreadHomeOdds &&
      spreadAwayOdds &&
      spreadHomeLine &&
      spreadAwayLine &&
      !seenKeys.has(`${spreadType}|${spreadHomeLine}`)
    ) {
      seenKeys.add(`${spreadType}|${spreadHomeLine}`);
      markets.push({
        type: spreadType,
        category: 'HANDICAP',
        name:
          spreadType === 'RUN_LINE'
            ? 'Run Line'
            : spreadType === 'PUCK_LINE'
              ? 'Puck Line'
              : 'Handicap / Point Spread',
        line: spreadHomeLine,
        isMain: false,
        providerMarketKey: 'spreads',
        providerMarketId: `${eventRef}:${spreadType}:${spreadHomeLine}`,
        selections: [
          { code: `HOME_${spreadHomeLine}`, name: `${homeName} (${spreadHomeLine})`, oddsScaled: spreadHomeOdds, providerSelectionId: `${eventRef}:SPREAD:${spreadHomeLine}:HOME` },
          { code: `AWAY_${spreadAwayLine}`, name: `${awayName} (${spreadAwayLine})`, oddsScaled: spreadAwayOdds, providerSelectionId: `${eventRef}:SPREAD:${spreadHomeLine}:AWAY` },
        ],
      });
    }
  }

  return markets;
}

export class EspnPublicSportsAdapter implements ISportsDataProvider {
  readonly code = 'ESPN_LIVE_FEED';
  readonly name = 'ESPN Live International Scoreboard (Public Fallback)';
  readonly priority = 5;
  readonly role: ProviderRole = 'FALLBACK';

  getCapabilities(): ProviderCapabilities {
    return {
      priority: this.priority,
      role: this.role,
      supportsWebSocket: false,
      transport: 'REST_POLLING',
      supportsPreMatch: true,
      supportsLiveOdds: true,
      supportsPlayerProps: false,
      supportsAlternativeLines: false,
      supportsCornersCards: false,
      supportsHistoricalOdds: false,
      realMoneyAuthorized: false,
      requiredEnvVars: ['ESPN_FEED_ENABLED'],
      documentationUrl: 'https://site.api.espn.com/',
      commercialModel: 'Zero-key public scoreboard feed (DraftKings headline lines across 26 leagues)',
    };
  }

  isConfigured(): boolean {
    return process.env.ESPN_FEED_ENABLED !== 'false';
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    if (!this.isConfigured()) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: false,
        ok: false,
        message: 'ESPN live sports feed is disabled via ESPN_FEED_ENABLED=false.',
      };
    }

    const startedAt = Date.now();
    try {
      const res = await fetch(
        'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
        {
          headers: { Accept: 'application/json', 'User-Agent': 'ICZPLAY-Sportsbook/1.0' },
          signal: AbortSignal.timeout(6000),
        },
      );
      const latencyMs = Date.now() - startedAt;
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: res.ok,
        httpStatus: res.status,
        latencyMs,
        message: res.ok
          ? 'Connected to ESPN Live International Sports Scoreboard'
          : `ESPN HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: err instanceof Error ? err.message : 'Network error connecting to ESPN feed',
      };
    }
  }

  async fetchFixturesAndOdds(sportSlug?: string, dateIso?: string): Promise<ProviderSyncResult> {
    if (!this.isConfigured()) {
      return {
        providerCode: this.code,
        events: [],
        scores: [],
        error: 'ESPN feed disabled',
        latencyMs: 0,
      };
    }

    const startedAt = Date.now();
    const targetLeagues = sportSlug
      ? ESPN_LEAGUES.filter((l) => l.competition.sportSlug === sportSlug)
      : ESPN_LEAGUES;

    const dateParam =
      dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
        ? `?dates=${dateIso.replace(/-/g, '')}`
        : '';

    const events: NormalizedEvent[] = [];
    const scores: NormalizedScoreUpdate[] = [];
    const errors: string[] = [];
    let lastHttpStatus: number | undefined;
    const seenExternalRefs = new Set<string>();

    const parseRawEvents = (league: EspnLeagueMapping, rawEvents: EspnEventRaw[]) => {
      for (const rawEvt of rawEvents) {
        const compList: Array<{ comp: EspnCompetitionRaw; tournamentName?: string }> = [];

        if (league.isTennis && Array.isArray(rawEvt.groupings)) {
          for (const grp of rawEvt.groupings) {
            for (const gComp of grp.competitions || []) {
              compList.push({ comp: gComp, tournamentName: rawEvt.name });
            }
          }
        }

        if (compList.length === 0 && Array.isArray(rawEvt.competitions)) {
          for (const c of rawEvt.competitions) {
            compList.push({ comp: c });
          }
        }

        for (const entry of compList) {
          try {
            const comp = entry.comp;
            if (!comp) continue;
            const competitors = comp.competitors || [];
            if (competitors.length < 2) continue;

            const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[0];
            const awayComp =
              competitors.find((c) => c.homeAway === 'away' && c !== homeComp) || competitors[1];

            const homeName = (
              homeComp.team?.displayName ||
              homeComp.athlete?.displayName ||
              homeComp.team?.shortDisplayName ||
              homeComp.team?.name ||
              ''
            ).trim();
            const awayName = (
              awayComp.team?.displayName ||
              awayComp.athlete?.displayName ||
              awayComp.team?.shortDisplayName ||
              awayComp.team?.name ||
              ''
            ).trim();

            if (!homeName || !awayName) continue;
            if (/^tbd\b/i.test(homeName) || /^tbd\b/i.test(awayName)) continue;

            const compId = String(comp.id || rawEvt.id || '').trim();
            if (!compId) continue;

            const externalRef = `espn_${league.competition.slug}_${compId}`;
            if (seenExternalRefs.has(externalRef)) continue;
            seenExternalRefs.add(externalRef);

            const startIso = comp.date || rawEvt.date;
            const startTime = startIso ? new Date(startIso) : new Date();
            if (Number.isNaN(startTime.getTime())) continue;

            const mappedStatus = mapEspnStatus(comp.status || rawEvt.status);
            const homeScore = Number.parseInt(String(homeComp.score ?? '0'), 10) || 0;
            const awayScore = Number.parseInt(String(awayComp.score ?? '0'), 10) || 0;

            const competitionInfo: NormalizedCompetition = entry.tournamentName
              ? {
                  ...league.competition,
                  name: `${league.competition.name} · ${entry.tournamentName}`,
                }
              : league.competition;

            const markets = buildEspnMarkets(
              comp,
              league.competition.sportSlug,
              homeName,
              awayName,
              externalRef,
            );
            const statsJson = extractEspnStatsJson(homeComp, awayComp);

            events.push({
              externalRef,
              providerCode: this.code,
              sportSlug: league.competition.sportSlug,
              competition: competitionInfo,
              homeTeamName: homeName,
              awayTeamName: awayName,
              homeLogoUrl: homeComp.team?.logo || null,
              awayLogoUrl: awayComp.team?.logo || null,
              startTime,
              status: mappedStatus.status,
              homeScore,
              awayScore,
              matchMinute: mappedStatus.matchMinute,
              period: mappedStatus.period,
              isFeatured: Boolean(league.competition.isFeatured),
              statsJson,
              rawPayload: {
                espnEventId: rawEvt.id,
                compId,
                leaguePath: league.path,
                rawOddsEntriesCount: Array.isArray(comp.odds) ? comp.odds.length : 0,
                rawOddsSample: comp.odds?.[0] || null,
              },
              markets,
            });

            if (mappedStatus.status === 'LIVE' || mappedStatus.status === 'FINISHED') {
              scores.push({
                externalRef,
                providerCode: this.code,
                status: mappedStatus.status,
                homeScore,
                awayScore,
                matchMinute: mappedStatus.matchMinute,
                period: mappedStatus.period,
              });
            }
          } catch (err) {
            errors.push(err instanceof Error ? err.message : String(err));
          }
        }
      }
    };

    const tomorrowIsoCompact = new Date(Date.now() + 86400_000).toISOString().slice(0, 10).replace(/-/g, '');
    const batchSize = 8;
    for (let i = 0; i < targetLeagues.length; i += batchSize) {
      const batch = targetLeagues.slice(i, i + batchSize);
      const results = await Promise.allSettled(
        batch.map(async (league) => {
          const url = `https://site.api.espn.com/apis/site/v2/sports/${league.path}/scoreboard${dateParam}`;
          const res = await fetch(url, {
            headers: { Accept: 'application/json', 'User-Agent': 'ICZPLAY-Sportsbook/1.0' },
            signal: AbortSignal.timeout(7000),
          });
          lastHttpStatus = res.status;
          if (!res.ok) {
            throw new Error(`HTTP ${res.status} for ${league.path}`);
          }
          const payload = (await res.json()) as { events?: EspnEventRaw[] };
          const rawEvents = payload.events || [];

          if (!dateIso && league.fetchTomorrowIfEmpty) {
            const hasLiveOrUpcoming = rawEvents.some((ev) => {
              const st = ev.status?.type?.state;
              return st === 'in' || st === 'pre';
            });
            if (!hasLiveOrUpcoming) {
              try {
                const tomorrowRes = await fetch(
                  `https://site.api.espn.com/apis/site/v2/sports/${league.path}/scoreboard?dates=${tomorrowIsoCompact}`,
                  {
                    headers: { Accept: 'application/json', 'User-Agent': 'ICZPLAY-Sportsbook/1.0' },
                    signal: AbortSignal.timeout(6000),
                  },
                );
                if (tomorrowRes.ok) {
                  const tPayload = (await tomorrowRes.json()) as { events?: EspnEventRaw[] };
                  rawEvents.push(...(tPayload.events || []));
                }
              } catch {
                // Tomorrow lookup is optional enrichment
              }
            }
          }

          return { league, rawEvents };
        }),
      );

      for (const settled of results) {
        if (settled.status === 'rejected') {
          errors.push(
            settled.reason instanceof Error ? settled.reason.message : String(settled.reason),
          );
          continue;
        }
        parseRawEvents(settled.value.league, settled.value.rawEvents);
      }
    }

    return {
      providerCode: this.code,
      events,
      scores,
      httpStatus: lastHttpStatus,
      latencyMs: Date.now() - startedAt,
      error: events.length === 0 && errors.length > 0 ? errors[0] : undefined,
    };
  }

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    return [];
  }
}
