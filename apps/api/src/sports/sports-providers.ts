import {
  ISportsDataProvider,
  NormalizedCompetition,
  NormalizedEvent,
  NormalizedMarket,
  NormalizedOddsUpdate,
  NormalizedScoreUpdate,
  ProviderHealthStatus,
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

export class TheOddsApiAdapter implements ISportsDataProvider {
  readonly code = 'THE_ODDS_API';
  readonly name = 'The Odds API (Global Odds, Fixtures & Scores)';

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
      const latencyMs = Date.now() - startedAt;
      if (!res.ok) {
        return {
          providerCode: this.code,
          name: this.name,
          configured: true,
          ok: false,
          httpStatus: res.status,
          latencyMs,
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

    if (sportSlug && sportSlug !== 'tennis' && base.length > 0) {
      return base;
    }

    // Dynamically discover active ATP/WTA Tennis keys when needed
    if (!sportSlug || sportSlug === 'tennis') {
      const apiKey = this.getApiKey();
      if (apiKey) {
        try {
          const res = await fetch(
            `https://api.the-odds-api.com/v4/sports/?apiKey=${encodeURIComponent(apiKey)}`,
            { signal: AbortSignal.timeout(8000) },
          );
          if (res.ok) {
            const items = (await res.json()) as OddsApiSportListItem[];
            for (const s of items) {
              if (!s.active) continue;
              if (s.key.startsWith('tennis_atp') || s.key.startsWith('tennis_wta')) {
                base.push({
                  sportKey: s.key,
                  competition: {
                    slug: s.key.replace(/_/g, '-'),
                    name: s.title,
                    sportSlug: 'tennis',
                    country: 'International',
                    region: inferTennisRegion(s.title),
                    externalKey: s.key,
                    isFeatured: true,
                  },
                });
              }
            }
          }
        } catch {
          // Graceful skip if dynamic tennis discovery fails
        }
      }
    }

    return base;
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
          if (scoreRes.ok) {
            const scoreItems = (await scoreRes.json()) as OddsApiScoreItem[];
            for (const s of scoreItems) scoreMap.set(s.id, s);
          }
        } catch {
          // Live scores optional if endpoint returns unavailable
        }

        const nowMs = Date.now();
        for (const item of oddsItems) {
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
              externalRef: `theodds:${item.id}`,
              providerCode: this.code,
              status,
              homeScore: Number.isFinite(homeScore) ? homeScore : 0,
              awayScore: Number.isFinite(awayScore) ? awayScore : 0,
            });
          }

          const markets: NormalizedMarket[] = [];
          const bookmakerMarkets = item.bookmakers?.[0]?.markets || [];

          for (const bm of bookmakerMarkets) {
            const outcomes = bm.outcomes || [];
            if (outcomes.length === 0) continue;

            if (bm.key === 'h2h') {
              const hasDraw = outcomes.some((o) => o.name.toLowerCase() === 'draw');
              const isFootball = mapping.competition.sportSlug === 'football';
              markets.push({
                type: hasDraw || isFootball ? '1X2' : 'MONEYLINE',
                name: hasDraw || isFootball ? 'Match Result (1X2)' : 'Match Winner',
                isMain: true,
                selections: outcomes.map((o) => ({
                  code:
                    o.name === item.home_team
                      ? 'HOME'
                      : o.name === item.away_team
                        ? 'AWAY'
                        : o.name.toLowerCase() === 'draw'
                          ? 'DRAW'
                          : o.name.toUpperCase().slice(0, 16),
                  name: o.name,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            } else if (bm.key === 'totals') {
              const line = outcomes[0]?.point != null ? String(outcomes[0].point) : '2.5';
              markets.push({
                type: 'OVER_UNDER',
                name: `Over / Under ${line}`,
                line,
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name.toUpperCase().startsWith('OVER') ? 'OVER' : 'UNDER',
                  name: `${o.name} ${line}`,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            } else if (bm.key === 'spreads') {
              const line = outcomes[0]?.point != null ? String(outcomes[0].point) : '0';
              markets.push({
                type:
                  mapping.competition.sportSlug === 'basketball' ||
                  mapping.competition.sportSlug === 'american-football'
                    ? 'POINT_SPREAD'
                    : 'ASIAN_HANDICAP',
                name: 'Handicap / Point Spread',
                line,
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name === item.home_team ? 'HOME' : 'AWAY',
                  name: `${o.name} (${o.point ?? line})`,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            }
          }

          if (markets.length === 0) continue;

          events.push({
            externalRef: `theodds:${item.id}`,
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
            markets: [],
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
