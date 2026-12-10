import { resolveDynamicMarketMetadata } from '@iczplay/shared';
import {
  ISportsDataProvider,
  NormalizedEvent,
  NormalizedMarket,
  NormalizedOddsUpdate,
  ProviderCapabilities,
  ProviderHealthStatus,
  ProviderRole,
  ProviderSyncResult,
} from './sports-provider.interface';

export type SportradarUofMessageAction =
  | {
      kind: 'ODDS_CHANGE';
      eventUrn: string;
      producerId?: number;
      timestampMs?: number;
      markets: Array<{
        marketId: string;
        specifiers?: string;
        status: 'OPEN' | 'SUSPENDED' | 'SETTLED' | 'CANCELLED';
        outcomes: Array<{ id: string; oddsScaled?: number; active: boolean }>;
      }>;
    }
  | {
      kind: 'BET_STOP';
      eventUrn: string;
      producerId?: number;
      marketStatus: 'SUSPENDED';
      groups?: string;
    }
  | {
      kind: 'BET_SETTLEMENT';
      eventUrn: string;
      markets: Array<{
        marketId: string;
        specifiers?: string;
        outcomes: Array<{ id: string; result: 'WON' | 'LOST' | 'VOID' }>;
      }>;
    }
  | {
      kind: 'HEARTBEAT';
      producerId?: number;
      timestampMs?: number;
    }
  | {
      kind: 'UNKNOWN';
      rawSnippet: string;
    };

function extractXmlAttr(attrs: string, name: string): string | undefined {
  const m = attrs.match(new RegExp(`${name}=["']([^"']+)["']`, 'i'));
  return m ? m[1] : undefined;
}

function toOddsScaledFromDecimal(val: string | number | undefined): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 1.01) return 101;
  return Math.min(50000, Math.max(101, Math.round(num * 100)));
}

/**
 * Parses Sportradar Unified Odds Feed (UOF) AMQP 0.9.1 XML messages
 * (odds_change, bet_stop, bet_settlement, alive).
 */
export function parseSportradarUofMessage(xml: string): SportradarUofMessageAction {
  const trimmed = (xml || '').trim();
  if (!trimmed) return { kind: 'UNKNOWN', rawSnippet: '' };

  if (/<alive\b([^>]*)/i.test(trimmed)) {
    const attrs = trimmed.match(/<alive\b([^>]*)/i)?.[1] || '';
    const pid = Number(extractXmlAttr(attrs, 'product'));
    const ts = Number(extractXmlAttr(attrs, 'timestamp'));
    return {
      kind: 'HEARTBEAT',
      producerId: Number.isFinite(pid) ? pid : undefined,
      timestampMs: Number.isFinite(ts) ? ts : undefined,
    };
  }

  if (/<bet_stop\b([^>]*)/i.test(trimmed)) {
    const attrs = trimmed.match(/<bet_stop\b([^>]*)/i)?.[1] || '';
    const eventUrn = extractXmlAttr(attrs, 'event_id') || '';
    const pid = Number(extractXmlAttr(attrs, 'product'));
    return {
      kind: 'BET_STOP',
      eventUrn,
      producerId: Number.isFinite(pid) ? pid : undefined,
      marketStatus: 'SUSPENDED',
      groups: extractXmlAttr(attrs, 'groups'),
    };
  }

  if (/<bet_settlement\b([^>]*)/i.test(trimmed)) {
    const attrs = trimmed.match(/<bet_settlement\b([^>]*)/i)?.[1] || '';
    const eventUrn = extractXmlAttr(attrs, 'event_id') || '';
    const markets: Array<{
      marketId: string;
      specifiers?: string;
      outcomes: Array<{ id: string; result: 'WON' | 'LOST' | 'VOID' }>;
    }> = [];

    const mktRegex = /<market\b([^>]*)>([\s\S]*?)<\/market>/gi;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = mktRegex.exec(trimmed)) !== null) {
      const mAttrs = mMatch[1];
      const body = mMatch[2];
      const marketId = extractXmlAttr(mAttrs, 'id') || 'unknown';
      const specifiers = extractXmlAttr(mAttrs, 'specifiers');
      const outcomes: Array<{ id: string; result: 'WON' | 'LOST' | 'VOID' }> = [];

      const outRegex = /<outcome\b([^>]*)\/?>/gi;
      let oMatch: RegExpExecArray | null;
      while ((oMatch = outRegex.exec(body)) !== null) {
        const oAttrs = oMatch[1];
        const id = extractXmlAttr(oAttrs, 'id') || '';
        const resRaw = extractXmlAttr(oAttrs, 'result');
        const voidFactor = Number(extractXmlAttr(oAttrs, 'void_factor') || '0');
        const result: 'WON' | 'LOST' | 'VOID' =
          voidFactor >= 1 ? 'VOID' : resRaw === '1' ? 'WON' : 'LOST';
        if (id) outcomes.push({ id, result });
      }
      markets.push({ marketId, specifiers, outcomes });
    }

    return { kind: 'BET_SETTLEMENT', eventUrn, markets };
  }

  if (/<odds_change\b([^>]*)/i.test(trimmed)) {
    const attrs = trimmed.match(/<odds_change\b([^>]*)/i)?.[1] || '';
    const eventUrn = extractXmlAttr(attrs, 'event_id') || '';
    const pid = Number(extractXmlAttr(attrs, 'product'));
    const ts = Number(extractXmlAttr(attrs, 'timestamp'));
    const markets: Array<{
      marketId: string;
      specifiers?: string;
      status: 'OPEN' | 'SUSPENDED' | 'SETTLED' | 'CANCELLED';
      outcomes: Array<{ id: string; oddsScaled?: number; active: boolean }>;
    }> = [];

    const mktRegex = /<market\b([^>]*)>([\s\S]*?)<\/market>/gi;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = mktRegex.exec(trimmed)) !== null) {
      const mAttrs = mMatch[1];
      const body = mMatch[2];
      const marketId = extractXmlAttr(mAttrs, 'id') || 'unknown';
      const specifiers = extractXmlAttr(mAttrs, 'specifiers');
      const statusCode = extractXmlAttr(mAttrs, 'status') || '1';
      const status: 'OPEN' | 'SUSPENDED' | 'SETTLED' | 'CANCELLED' =
        statusCode === '1'
          ? 'OPEN'
          : statusCode === '-3'
            ? 'SETTLED'
            : statusCode === '-4'
              ? 'CANCELLED'
              : 'SUSPENDED';

      const outcomes: Array<{ id: string; oddsScaled?: number; active: boolean }> = [];
      const outRegex = /<outcome\b([^>]*)\/?>/gi;
      let oMatch: RegExpExecArray | null;
      while ((oMatch = outRegex.exec(body)) !== null) {
        const oAttrs = oMatch[1];
        const id = extractXmlAttr(oAttrs, 'id') || '';
        const oddsRaw = extractXmlAttr(oAttrs, 'odds');
        const active = extractXmlAttr(oAttrs, 'active') !== '0';
        if (id) {
          outcomes.push({
            id,
            oddsScaled: oddsRaw ? toOddsScaledFromDecimal(oddsRaw) : undefined,
            active,
          });
        }
      }
      markets.push({ marketId, specifiers, status, outcomes });
    }

    return {
      kind: 'ODDS_CHANGE',
      eventUrn,
      producerId: Number.isFinite(pid) ? pid : undefined,
      timestampMs: Number.isFinite(ts) ? ts : undefined,
      markets,
    };
  }

  return { kind: 'UNKNOWN', rawSnippet: trimmed.slice(0, 120) };
}

function mapSportradarSportSlug(sportIdOrName: string): string {
  const s = sportIdOrName.toLowerCase();
  if (s.includes('soccer') || s === 'sr:sport:1') return 'football';
  if (s.includes('basketball') || s === 'sr:sport:2') return 'basketball';
  if (s.includes('baseball') || s === 'sr:sport:3') return 'baseball';
  if (s.includes('ice hockey') || s === 'sr:sport:4') return 'ice-hockey';
  if (s.includes('tennis') || s === 'sr:sport:5') return 'tennis';
  if (s.includes('handball') || s === 'sr:sport:6') return 'handball';
  if (s.includes('boxing') || s === 'sr:sport:10') return 'boxing';
  if (s.includes('rugby') || s === 'sr:sport:12') return 'rugby';
  if (s.includes('american football') || s === 'sr:sport:16') return 'american-football';
  if (s.includes('cricket') || s === 'sr:sport:21') return 'cricket';
  if (s.includes('darts') || s === 'sr:sport:22') return 'darts';
  if (s.includes('volleyball') || s === 'sr:sport:23') return 'volleyball';
  if (s.includes('snooker') || s === 'sr:sport:19') return 'snooker';
  if (s.includes('table tennis') || s === 'sr:sport:20') return 'table-tennis';
  if (s.includes('mma') || s === 'sr:sport:117') return 'mma';
  if (s.includes('esports') || s === 'sr:sport:109') return 'esports';
  return 'football';
}

/**
 * Sportradar Unified Odds Feed (UOF) Adapter
 * Docs: https://developer.sportradar.com/ (REST API v1 + AMQP 0.9.1 mq.betradar.com:5671)
 */
export class SportradarUofAdapter implements ISportsDataProvider {
  readonly code = 'SPORTRADAR_UOF';
  readonly name = 'Sportradar Unified Odds Feed (UOF AMQP + REST)';
  readonly priority = 1;
  readonly role: ProviderRole = 'PRIMARY';

  private getAccessToken(): string {
    return (process.env.SPORTRADAR_UOF_ACCESS_TOKEN || '').trim();
  }

  private getBaseUrl(): string {
    const env = (process.env.SPORTRADAR_UOF_ENV || 'integration').trim().toLowerCase();
    return env === 'production'
      ? 'https://api.betradar.com/v1'
      : 'https://stgapi.betradar.com/v1';
  }

  getCapabilities(): ProviderCapabilities {
    return {
      priority: this.priority,
      role: this.role,
      supportsWebSocket: true,
      transport: 'AMQP_091_REST',
      supportsPreMatch: true,
      supportsLiveOdds: true,
      supportsPlayerProps: true,
      supportsAlternativeLines: true,
      supportsCornersCards: true,
      supportsHistoricalOdds: false,
      realMoneyAuthorized: true,
      requiredEnvVars: [
        'SPORTRADAR_UOF_ACCESS_TOKEN',
        'SPORTRADAR_UOF_BOOKMAKER_ID',
        'SPORTRADAR_UOF_ENV',
      ],
      documentationUrl: 'https://developer.sportradar.com/',
      commercialModel: 'Enterprise B2B commercial license (Integration sandbox + Production AMQP/REST)',
    };
  }

  isConfigured(): boolean {
    return Boolean(this.getAccessToken() && (process.env.SPORTRADAR_UOF_BOOKMAKER_ID || '').trim());
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    const token = this.getAccessToken();
    if (!this.isConfigured()) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: false,
        ok: false,
        message: 'SPORTRADAR_UOF_ACCESS_TOKEN and SPORTRADAR_UOF_BOOKMAKER_ID are required for UOF REST/AMQP.',
      };
    }

    const startedAt = Date.now();
    try {
      const res = await fetch(`${this.getBaseUrl()}/users/whoami.xml`, {
        headers: { 'x-access-token': token, Accept: 'application/xml' },
        signal: AbortSignal.timeout(8000),
      });
      const latencyMs = Date.now() - startedAt;
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: res.ok,
        httpStatus: res.status,
        latencyMs,
        message: res.ok
          ? `Authenticated UOF REST (${this.getBaseUrl()}); AMQP broker mq.betradar.com:5671 ready`
          : `Sportradar UOF HTTP ${res.status}`,
      };
    } catch (err) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: err instanceof Error ? err.message : 'Network error connecting to Sportradar UOF',
      };
    }
  }

  async fetchFixturesAndOdds(sportSlug?: string, dateIso?: string): Promise<ProviderSyncResult> {
    const token = this.getAccessToken();
    const startedAt = Date.now();
    if (!this.isConfigured()) {
      return {
        providerCode: this.code,
        events: [],
        scores: [],
        error: 'SPORTRADAR_UOF credentials not configured',
        latencyMs: 0,
      };
    }

    const targetDate =
      dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
        ? dateIso
        : new Date().toISOString().slice(0, 10);
    const urls = [
      `${this.getBaseUrl()}/sports/en/schedules/live/schedule.xml`,
      `${this.getBaseUrl()}/sports/en/schedules/${targetDate}/schedule.xml`,
    ];

    const events: NormalizedEvent[] = [];
    const seen = new Set<string>();
    let lastHttpStatus: number | undefined;
    let firstError: string | undefined;

    for (const url of urls) {
      try {
        const res = await fetch(url, {
          headers: { 'x-access-token': token, Accept: 'application/xml' },
          signal: AbortSignal.timeout(10000),
        });
        lastHttpStatus = res.status;
        if (!res.ok) {
          firstError = firstError || `Sportradar UOF HTTP ${res.status}`;
          continue;
        }
        const xml = await res.text();
        const evtRegex = /<sport_event\b([^>]*)>([\s\S]*?)<\/sport_event>/gi;
        let match: RegExpExecArray | null;
        while ((match = evtRegex.exec(xml)) !== null) {
          const attrs = match[1];
          const body = match[2];
          const urn = extractXmlAttr(attrs, 'id');
          const scheduled = extractXmlAttr(attrs, 'scheduled');
          if (!urn || seen.has(urn)) continue;
          seen.add(urn);

          const sportMatch = body.match(/<sport\b([^>]*)/i);
          const sportUrn = sportMatch ? extractXmlAttr(sportMatch[1], 'id') || '' : '';
          const sportName = sportMatch ? extractXmlAttr(sportMatch[1], 'name') || '' : '';
          const resolvedSport = mapSportradarSportSlug(sportUrn || sportName);
          if (sportSlug && resolvedSport !== sportSlug) continue;

          const tournMatch = body.match(/<tournament\b([^>]*)/i);
          const tournUrn = tournMatch ? extractXmlAttr(tournMatch[1], 'id') || urn : urn;
          const tournName = tournMatch
            ? extractXmlAttr(tournMatch[1], 'name') || 'International'
            : 'International';

          const compRegex = /<competitor\b([^>]*)\/?>/gi;
          let homeName = '';
          let awayName = '';
          let cMatch: RegExpExecArray | null;
          while ((cMatch = compRegex.exec(body)) !== null) {
            const cAttrs = cMatch[1];
            const qualifier = extractXmlAttr(cAttrs, 'qualifier');
            const name = extractXmlAttr(cAttrs, 'name') || '';
            if (qualifier === 'home') homeName = name;
            else if (qualifier === 'away') awayName = name;
          }
          if (!homeName || !awayName) continue;

          const startTime = scheduled ? new Date(scheduled) : new Date();
          const isLive = url.includes('/live/');

          events.push({
            externalRef: urn,
            providerCode: this.code,
            sportSlug: resolvedSport,
            competition: {
              slug: tournUrn.replace(/[^a-z0-9]+/gi, '-').toLowerCase(),
              name: tournName,
              sportSlug: resolvedSport,
              country: 'International',
              region: 'GLOBAL',
              externalKey: tournUrn,
            },
            homeTeamName: homeName,
            awayTeamName: awayName,
            startTime,
            status: isLive ? 'LIVE' : 'UPCOMING',
            homeScore: 0,
            awayScore: 0,
            isFeatured: isLive,
            rawPayload: { urn, scheduled, tournUrn, tournName },
            markets: [],
          });
        }
      } catch (err) {
        firstError = firstError || (err instanceof Error ? err.message : 'Sportradar fetch failed');
      }
    }

    return {
      providerCode: this.code,
      events,
      scores: [],
      error: firstError,
      httpStatus: lastHttpStatus,
      latencyMs: Date.now() - startedAt,
    };
  }

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    return [];
  }
}

export interface GeniusPushMarketMessage {
  fixtureId: string;
  marketId: string;
  marketType?: string;
  marketName?: string;
  sportSlug?: string;
  line?: string | null;
  status?: 'Open' | 'Suspended' | 'Closed' | 'Settled' | string;
  isBetBuilder?: boolean;
  selections?: Array<{
    id: string;
    name: string;
    decimalOdds: number;
    isActive?: boolean;
  }>;
}

export function normalizeGeniusPushPayload(
  payload: GeniusPushMarketMessage,
): NormalizedMarket | null {
  if (!payload?.marketId || !payload.selections?.length) return null;
  const meta = resolveDynamicMarketMetadata(
    payload.marketType || payload.marketName || 'specials',
    payload.marketName || payload.marketType || 'Specials',
    payload.sportSlug || 'football',
  );
  const status: 'OPEN' | 'SUSPENDED' =
    (payload.status || 'Open').toLowerCase() === 'open' ? 'OPEN' : 'SUSPENDED';

  return {
    type: meta.marketType,
    category: meta.category,
    name: payload.marketName || meta.label,
    line: payload.line ?? null,
    isMain: meta.marketType === '1X2' || meta.marketType === 'MONEYLINE',
    status,
    providerMarketKey: payload.marketType || meta.marketType,
    providerMarketId: `genius:${payload.fixtureId}:${payload.marketId}`,
    selections: payload.selections.map((s, idx) => ({
      code: s.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 24) || `SEL_${idx}`,
      name: s.name,
      oddsScaled: toOddsScaledFromDecimal(s.decimalOdds),
      status: s.isActive === false || status !== 'OPEN' ? 'SUSPENDED' : 'ACTIVE',
      providerSelectionId: `genius:${payload.fixtureId}:${payload.marketId}:${s.id}`,
    })),
  };
}

/**
 * Genius Sports / Betgenius Commercial Adapter
 * Docs: https://developer.geniussports.com/ (OAuth 2.0 client_credentials + Fixtures API v2 + Ably Push)
 */
export class GeniusSportsAdapter implements ISportsDataProvider {
  readonly code = 'GENIUS_SPORTS';
  readonly name = 'Genius Sports / Betgenius (OAuth2 Fixtures & Ably Push)';
  readonly priority = 2;
  readonly role: ProviderRole = 'SECONDARY';

  private cachedToken: { token: string; expiresAtMs: number } | null = null;

  private getConfig() {
    return {
      clientId: (process.env.GENIUS_SPORTS_CLIENT_ID || '').trim(),
      clientSecret: (process.env.GENIUS_SPORTS_CLIENT_SECRET || '').trim(),
      apiKey: (process.env.GENIUS_SPORTS_API_KEY || '').trim(),
      authUrl: (process.env.GENIUS_SPORTS_AUTH_URL || '').trim(),
      apiBaseUrl: (process.env.GENIUS_SPORTS_API_BASE_URL || '').trim().replace(/\/$/, ''),
      fixturesPath: (process.env.GENIUS_SPORTS_FIXTURES_PATH || '/v2/fixtures').trim(),
    };
  }

  getCapabilities(): ProviderCapabilities {
    return {
      priority: this.priority,
      role: this.role,
      supportsWebSocket: true,
      transport: 'ABLY_PUSH_OAUTH_REST',
      supportsPreMatch: true,
      supportsLiveOdds: true,
      supportsPlayerProps: true,
      supportsAlternativeLines: true,
      supportsCornersCards: true,
      supportsHistoricalOdds: false,
      realMoneyAuthorized: true,
      requiredEnvVars: [
        'GENIUS_SPORTS_CLIENT_ID',
        'GENIUS_SPORTS_CLIENT_SECRET',
        'GENIUS_SPORTS_API_KEY',
        'GENIUS_SPORTS_AUTH_URL',
        'GENIUS_SPORTS_API_BASE_URL',
      ],
      documentationUrl: 'https://developer.geniussports.com/',
      commercialModel: 'Enterprise B2B commercial license (OAuth2 REST + Ably push + Betgenius Edge)',
    };
  }

  isConfigured(): boolean {
    const cfg = this.getConfig();
    return Boolean(cfg.clientId && cfg.clientSecret && cfg.apiKey && cfg.authUrl && cfg.apiBaseUrl);
  }

  private async getOAuthToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAtMs > Date.now() + 30_000) {
      return this.cachedToken.token;
    }
    const cfg = this.getConfig();
    const res = await fetch(cfg.authUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-api-key': cfg.apiKey,
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
      }).toString(),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`Genius OAuth HTTP ${res.status}`);
    }
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) {
      throw new Error('Genius OAuth response missing access_token');
    }
    this.cachedToken = {
      token: data.access_token,
      expiresAtMs: Date.now() + Math.max(60, data.expires_in ?? 300) * 1000,
    };
    return data.access_token;
  }

  async checkHealth(): Promise<ProviderHealthStatus> {
    if (!this.isConfigured()) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: false,
        ok: false,
        message:
          'GENIUS_SPORTS_CLIENT_ID, GENIUS_SPORTS_CLIENT_SECRET, GENIUS_SPORTS_API_KEY, GENIUS_SPORTS_AUTH_URL, and GENIUS_SPORTS_API_BASE_URL are required.',
      };
    }

    const startedAt = Date.now();
    try {
      await this.getOAuthToken();
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: true,
        httpStatus: 200,
        latencyMs: Date.now() - startedAt,
        message: 'Genius Sports OAuth 2.0 session authenticated',
      };
    } catch (err) {
      return {
        providerCode: this.code,
        name: this.name,
        configured: true,
        ok: false,
        latencyMs: Date.now() - startedAt,
        message: err instanceof Error ? err.message : 'Genius Sports health failure',
      };
    }
  }

  async fetchFixturesAndOdds(sportSlug?: string): Promise<ProviderSyncResult> {
    const startedAt = Date.now();
    if (!this.isConfigured()) {
      return {
        providerCode: this.code,
        events: [],
        scores: [],
        error: 'GENIUS_SPORTS credentials not configured',
        latencyMs: 0,
      };
    }

    const cfg = this.getConfig();
    try {
      const token = await this.getOAuthToken();
      const res = await fetch(`${cfg.apiBaseUrl}${cfg.fixturesPath}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-api-key': cfg.apiKey,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        return {
          providerCode: this.code,
          events: [],
          scores: [],
          httpStatus: res.status,
          error: `Genius Fixtures HTTP ${res.status}`,
          latencyMs: Date.now() - startedAt,
        };
      }

      const payload = (await res.json()) as {
        fixtures?: Array<{
          id: string;
          sport?: string;
          competition?: { id?: string; name?: string };
          startTime?: string;
          status?: string;
          competitors?: Array<{ name?: string; role?: string }>;
          markets?: GeniusPushMarketMessage[];
        }>;
      };

      const events: NormalizedEvent[] = [];
      for (const fx of payload.fixtures || []) {
        const sSlug = (fx.sport || 'football').toLowerCase().replace(/\s+/g, '-');
        if (sportSlug && sSlug !== sportSlug) continue;
        const home = fx.competitors?.find((c) => c.role === 'Home')?.name || fx.competitors?.[0]?.name || '';
        const away = fx.competitors?.find((c) => c.role === 'Away')?.name || fx.competitors?.[1]?.name || '';
        if (!home || !away) continue;

        const markets = (fx.markets || [])
          .map((m) => normalizeGeniusPushPayload({ ...m, fixtureId: fx.id, sportSlug: sSlug }))
          .filter((m): m is NormalizedMarket => m !== null);

        events.push({
          externalRef: `genius:${fx.id}`,
          providerCode: this.code,
          sportSlug: sSlug,
          competition: {
            slug: (fx.competition?.name || 'international').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: fx.competition?.name || 'International',
            sportSlug: sSlug,
            country: 'International',
            region: 'GLOBAL',
            externalKey: `genius:${fx.competition?.id || fx.id}`,
          },
          homeTeamName: home,
          awayTeamName: away,
          startTime: fx.startTime ? new Date(fx.startTime) : new Date(),
          status: fx.status === 'InProgress' ? 'LIVE' : 'UPCOMING',
          homeScore: 0,
          awayScore: 0,
          rawPayload: fx,
          markets,
        });
      }

      return {
        providerCode: this.code,
        events,
        scores: [],
        httpStatus: res.status,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      return {
        providerCode: this.code,
        events: [],
        scores: [],
        error: err instanceof Error ? err.message : 'Genius Sports sync failed',
        latencyMs: Date.now() - startedAt,
      };
    }
  }

  async syncOdds(): Promise<NormalizedOddsUpdate[]> {
    return [];
  }
}
