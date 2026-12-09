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
            } else if (bm.key === 'totals' || bm.key === 'alternate_totals') {
              const byLine = new Map<string, typeof outcomes>();
              for (const o of outcomes) {
                const line = o.point != null ? String(o.point) : '2.5';
                const list = byLine.get(line) || [];
                list.push(o);
                byLine.set(line, list);
              }
              for (const [line, lineOutcomes] of byLine.entries()) {
                markets.push({
                  type: 'OVER_UNDER',
                  name: `Over / Under ${line}`,
                  line,
                  isMain: false,
                  selections: lineOutcomes.map((o) => ({
                    code: `${o.name.toUpperCase().startsWith('OVER') ? 'OVER' : 'UNDER'}_${line}`,
                    name: `${o.name} ${line}`,
                    oddsScaled: toOddsScaled(o.price),
                  })),
                });
              }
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
            } else if (bm.key === 'btts') {
              markets.push({
                type: 'BTTS',
                name: 'Both Teams to Score',
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name.toUpperCase().slice(0, 12),
                  name: o.name,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            } else if (bm.key === 'double_chance') {
              markets.push({
                type: 'DOUBLE_CHANCE',
                name: 'Double Chance',
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 16),
                  name: o.name,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            } else if (bm.key === 'draw_no_bet') {
              markets.push({
                type: 'DRAW_NO_BET',
                name: 'Draw No Bet',
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name === item.home_team ? 'HOME' : 'AWAY',
                  name: o.name,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            } else if (bm.key === 'h2h_h1') {
              markets.push({
                type: 'HT_RESULT',
                name: 'Half-Time Result',
                isMain: false,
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
            } else if (bm.key === 'h2h_q1') {
              markets.push({
                type: 'QUARTER_RESULT',
                name: '1st Quarter Winner',
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name === item.home_team ? 'HOME' : 'AWAY',
                  name: o.name,
                  oddsScaled: toOddsScaled(o.price),
                })),
              });
            } else if (bm.key === 'team_totals') {
              const line = outcomes[0]?.point != null ? String(outcomes[0].point) : undefined;
              markets.push({
                type: 'TEAM_TOTALS',
                name: line ? `Team Totals (${line})` : 'Team Totals',
                line,
                isMain: false,
                selections: outcomes.map((o) => ({
                  code: o.name.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20),
                  name: o.point != null ? `${o.name} (${o.point})` : o.name,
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
  team?: { displayName?: string; shortDisplayName?: string; name?: string };
  athlete?: { displayName?: string; shortName?: string };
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

function buildEspnMarkets(
  comp: EspnCompetitionRaw,
  sportSlug: string,
  homeName: string,
  awayName: string,
): NormalizedMarket[] {
  const odds0 = comp.odds?.[0];
  if (!odds0) return [];

  const markets: NormalizedMarket[] = [];

  const homeMl = americanOddsToDecimalScaled(
    odds0.moneyline?.home?.close?.odds ??
      odds0.moneyline?.home?.open?.odds ??
      odds0.homeTeamOdds?.moneyLine,
  );
  const awayMl = americanOddsToDecimalScaled(
    odds0.moneyline?.away?.close?.odds ??
      odds0.moneyline?.away?.open?.odds ??
      odds0.awayTeamOdds?.moneyLine,
  );
  const drawMl = americanOddsToDecimalScaled(
    odds0.moneyline?.draw?.close?.odds ??
      odds0.moneyline?.draw?.open?.odds ??
      odds0.drawOdds?.moneyLine,
  );

  if (homeMl && awayMl) {
    if (sportSlug === 'football' && drawMl) {
      markets.push({
        type: '1X2',
        name: 'Match Result (1X2)',
        isMain: true,
        selections: [
          { code: 'HOME', name: homeName, oddsScaled: homeMl },
          { code: 'DRAW', name: 'Draw', oddsScaled: drawMl },
          { code: 'AWAY', name: awayName, oddsScaled: awayMl },
        ],
      });
    } else {
      markets.push({
        type: 'MONEYLINE',
        name: 'Match Winner',
        isMain: true,
        selections: [
          { code: 'HOME', name: homeName, oddsScaled: homeMl },
          { code: 'AWAY', name: awayName, oddsScaled: awayMl },
        ],
      });
    }
  }

  const overOdds = americanOddsToDecimalScaled(
    odds0.total?.over?.close?.odds ?? odds0.total?.over?.open?.odds ?? odds0.overOdds,
  );
  const underOdds = americanOddsToDecimalScaled(
    odds0.total?.under?.close?.odds ?? odds0.total?.under?.open?.odds ?? odds0.underOdds,
  );
  const rawOverLine = odds0.total?.over?.close?.line ?? odds0.total?.over?.open?.line;
  const lineNum =
    rawOverLine !== undefined
      ? rawOverLine.replace(/^o/i, '')
      : odds0.overUnder !== undefined
        ? String(odds0.overUnder)
        : undefined;

  if (overOdds && underOdds && lineNum) {
    markets.push({
      type: 'OVER_UNDER',
      name: `Total (${lineNum})`,
      line: lineNum,
      isMain: markets.length === 0,
      selections: [
        { code: `OVER_${lineNum}`, name: `Over ${lineNum}`, oddsScaled: overOdds },
        { code: `UNDER_${lineNum}`, name: `Under ${lineNum}`, oddsScaled: underOdds },
      ],
    });
  }

  const spreadHomeOdds = americanOddsToDecimalScaled(
    odds0.pointSpread?.home?.close?.odds ??
      odds0.pointSpread?.home?.open?.odds ??
      odds0.homeTeamOdds?.spreadOdds,
  );
  const spreadAwayOdds = americanOddsToDecimalScaled(
    odds0.pointSpread?.away?.close?.odds ??
      odds0.pointSpread?.away?.open?.odds ??
      odds0.awayTeamOdds?.spreadOdds,
  );
  const fallbackSpreadHome =
    odds0.spread !== undefined ? (odds0.spread > 0 ? `+${odds0.spread}` : String(odds0.spread)) : undefined;
  const fallbackSpreadAway =
    odds0.spread !== undefined
      ? -odds0.spread > 0
        ? `+${-odds0.spread}`
        : String(-odds0.spread)
      : undefined;
  const spreadHomeLine =
    odds0.pointSpread?.home?.close?.line ??
    odds0.pointSpread?.home?.open?.line ??
    fallbackSpreadHome;
  const spreadAwayLine =
    odds0.pointSpread?.away?.close?.line ??
    odds0.pointSpread?.away?.open?.line ??
    fallbackSpreadAway;

  if (spreadHomeOdds && spreadAwayOdds && spreadHomeLine && spreadAwayLine) {
    markets.push({
      type: 'HANDICAP',
      name: 'Point Spread / Handicap',
      line: spreadHomeLine,
      isMain: false,
      selections: [
        { code: `HOME_${spreadHomeLine}`, name: `${homeName} (${spreadHomeLine})`, oddsScaled: spreadHomeOdds },
        { code: `AWAY_${spreadAwayLine}`, name: `${awayName} (${spreadAwayLine})`, oddsScaled: spreadAwayOdds },
      ],
    });
  }

  return markets;
}

export class EspnPublicSportsAdapter implements ISportsDataProvider {
  readonly code = 'ESPN_LIVE_FEED';
  readonly name = 'ESPN Live Sports Feed';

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
          const comp = entry.comp;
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
          );

          events.push({
            externalRef,
            providerCode: this.code,
            sportSlug: league.competition.sportSlug,
            competition: competitionInfo,
            homeTeamName: homeName,
            awayTeamName: awayName,
            startTime,
            status: mappedStatus.status,
            homeScore,
            awayScore,
            matchMinute: mappedStatus.matchMinute,
            period: mappedStatus.period,
            isFeatured: Boolean(league.competition.isFeatured),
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
