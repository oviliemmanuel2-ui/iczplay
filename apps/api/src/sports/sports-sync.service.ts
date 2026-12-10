import { Injectable, Logger } from '@nestjs/common';
import {
  DEFAULT_MARKET_TEMPLATES,
  INTERNATIONAL_SPORTS_CATALOG,
  getMarketCategory,
} from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../common/cache.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import {
  ApiSportsAdapter,
  EspnPublicSportsAdapter,
  TheOddsApiAdapter,
} from './sports-providers';
import {
  GeniusSportsAdapter,
  SportradarUofAdapter,
} from './enterprise-odds-providers';
import {
  BookmakerQuote,
  ISportsDataProvider,
  NormalizedEvent,
  NormalizedMarket,
  ProviderCapabilities,
  ProviderHealthStatus,
  ProviderRole,
} from './sports-provider.interface';

export interface LiveSnapshotEvent {
  id: string;
  externalRef: string;
  sportId: string;
  competitionId: string;
  startTime: string;
  status: 'UPCOMING' | 'LIVE' | 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED';
  homeScore: number;
  awayScore: number;
  matchMinute: number | null;
  period: string | null;
  isFeatured: boolean;
  providerCode: string | null;
  providerRefs?: Record<string, string>;
  oddsComparisonCount?: number;
  lastSyncedAt: string | null;
  isSimulated: boolean;
  statsJson: string | null;
  sport: {
    id: string;
    slug: string;
    name: string;
    icon: string;
    displayOrder: number;
  };
  competition: {
    id: string;
    slug: string;
    name: string;
    country: string;
    region: string;
    isFeatured: boolean;
  };
  homeTeam: { id: string; name: string; shortName: string; logoUrl?: string | null };
  awayTeam: { id: string; name: string; shortName: string; logoUrl?: string | null };
  markets: Array<{
    id: string;
    eventId: string;
    type: string;
    category: string;
    name: string;
    line: string | null;
    status: string;
    isMain: boolean;
    providerMarketId?: string | null;
    providerCode?: string | null;
    lastOddsUpdatedAt?: string | null;
    selections: Array<{
      id: string;
      marketId: string;
      code: string;
      name: string;
      oddsScaled: number;
      previousOddsScaled?: number | null;
      status: string;
      providerCode?: string | null;
      providerSelectionId?: string | null;
      bookmakerQuotes?: BookmakerQuote[];
    }>;
  }>;
  _count: { markets: number };
}

function makeShortName(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9 ]/g, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`.toUpperCase();
  }
  return cleaned.slice(0, 3).toUpperCase() || 'TM';
}

function slugifyId(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'item';
}

function normalizeTeamMatchKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

type MergedNormalizedEvent = NormalizedEvent & {
  providerRefs?: Record<string, string>;
};

export interface ProviderRuntimeTelemetry {
  providerCode: string;
  priority: number;
  role: ProviderRole;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  lastHttpStatus: number | null;
  lastLatencyMs: number | null;
  consecutiveErrors: number;
  failoverActive: boolean;
  rateLimitRemaining: number | null;
  rateLimitUsed: number | null;
  eventsLastFetched: number;
}

@Injectable()
export class SportsSyncService {
  private readonly logger = new Logger(SportsSyncService.name);
  private readonly providers: ISportsDataProvider[] = [
    new SportradarUofAdapter(),
    new GeniusSportsAdapter(),
    new TheOddsApiAdapter(),
    new ApiSportsAdapter(),
    new EspnPublicSportsAdapter(),
  ].sort((a, b) => a.priority - b.priority);
  private readonly inFlightSnapshots = new Map<string, Promise<LiveSnapshotEvent[]>>();
  private readonly dbSyncInFlight = new Map<string, Promise<void>>();
  private readonly lastDbSyncByKey = new Map<string, number>();
  private readonly previousOddsBySelectionId = new Map<string, number>();
  private readonly rawProviderPayloads = new Map<
    string,
    {
      key: string;
      eventId: string;
      externalRef: string;
      providerCode: string;
      capturedAt: string;
      payload: unknown;
    }
  >();
  private readonly providerRuntimeTelemetry = new Map<string, ProviderRuntimeTelemetry>();
  private readonly extendedMarketsCache = new Map<
    string,
    { fetchedAt: number; markets: NormalizedMarket[] }
  >();
  private eventMappingErrors: Array<{
    eventRef: string;
    providerCode: string;
    reason: string;
    timestamp: string;
  }> = [];
  private marketMappingErrors: Array<{
    eventRef: string;
    marketKey: string;
    providerCode: string;
    reason: string;
    timestamp: string;
  }> = [];
  private lastSuccessfulSyncAt: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly realtime: RealtimeGateway,
  ) {}

  getRegisteredProviders(): ISportsDataProvider[] {
    return this.providers;
  }

  private getOrInitTelemetry(provider: ISportsDataProvider): ProviderRuntimeTelemetry {
    const existing = this.providerRuntimeTelemetry.get(provider.code);
    if (existing) return existing;
    const init: ProviderRuntimeTelemetry = {
      providerCode: provider.code,
      priority: provider.priority,
      role: provider.role,
      lastAttemptAt: null,
      lastSuccessAt: null,
      lastError: null,
      lastHttpStatus: null,
      lastLatencyMs: null,
      consecutiveErrors: 0,
      failoverActive: false,
      rateLimitRemaining: null,
      rateLimitUsed: null,
      eventsLastFetched: 0,
    };
    this.providerRuntimeTelemetry.set(provider.code, init);
    return init;
  }

  private recordRawProviderPayload(entry: {
    eventId: string;
    externalRef: string;
    providerCode: string;
    payload: unknown;
  }): void {
    const key = `${entry.eventId}::${entry.providerCode}`;
    if (this.rawProviderPayloads.size >= 400 && !this.rawProviderPayloads.has(key)) {
      const oldestKey = this.rawProviderPayloads.keys().next().value;
      if (oldestKey) {
        this.rawProviderPayloads.delete(oldestKey);
      }
    }
    this.rawProviderPayloads.set(key, {
      key,
      eventId: entry.eventId,
      externalRef: entry.externalRef,
      providerCode: entry.providerCode,
      capturedAt: new Date().toISOString(),
      payload: entry.payload,
    });
  }

  private pushMappingError(
    kind: 'event' | 'market',
    error: { eventRef: string; marketKey?: string; providerCode: string; reason: string },
  ): void {
    const now = new Date().toISOString();
    if (kind === 'event') {
      this.eventMappingErrors.push({
        eventRef: error.eventRef,
        providerCode: error.providerCode,
        reason: error.reason,
        timestamp: now,
      });
      if (this.eventMappingErrors.length > 50) {
        this.eventMappingErrors = this.eventMappingErrors.slice(-50);
      }
    } else {
      this.marketMappingErrors.push({
        eventRef: error.eventRef,
        marketKey: error.marketKey || 'unknown',
        providerCode: error.providerCode,
        reason: error.reason,
        timestamp: now,
      });
      if (this.marketMappingErrors.length > 50) {
        this.marketMappingErrors = this.marketMappingErrors.slice(-50);
      }
    }
  }

  private toSnapshotEvent(evt: MergedNormalizedEvent): LiveSnapshotEvent {
    const sportMeta = INTERNATIONAL_SPORTS_CATALOG.find((s) => s.slug === evt.sportSlug) || {
      slug: evt.sportSlug,
      name: evt.sportSlug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      icon: '🏆',
      displayOrder: 50,
    };

    const eventId = evt.externalRef;
    const syncedIso = new Date().toISOString();
    const uniqueBookmakers = new Set<string>();
    const snapshotMarkets = evt.markets.map((m, mIdx) => {
      const marketId = `${eventId}_mkt_${mIdx}_${m.type}`;
      const marketProvider = m.providerCode ?? evt.providerCode;
      return {
        id: marketId,
        eventId,
        type: m.type,
        category: m.category || getMarketCategory(m.type),
        name: m.name,
        line: m.line ?? null,
        status: m.status || 'OPEN',
        isMain: m.isMain,
        providerMarketId: m.providerMarketId ?? null,
        providerCode: marketProvider,
        lastOddsUpdatedAt: syncedIso,
        selections: m.selections.map((s) => {
          const selId = `${marketId}_sel_${s.code}`;
          const prev = this.previousOddsBySelectionId.get(selId) ?? null;
          this.previousOddsBySelectionId.set(selId, s.oddsScaled);
          for (const q of s.bookmakerQuotes || []) {
            uniqueBookmakers.add(`${q.providerCode}:${q.bookmaker ?? 'default'}`);
          }
          return {
            id: selId,
            marketId,
            code: s.code,
            name: s.name,
            oddsScaled: s.oddsScaled,
            previousOddsScaled: prev && prev !== s.oddsScaled ? prev : null,
            status: s.status || 'ACTIVE',
            providerCode: marketProvider,
            providerSelectionId: s.providerSelectionId ?? null,
            bookmakerQuotes: s.bookmakerQuotes,
          };
        }),
      };
    });

    return {
      id: eventId,
      externalRef: evt.externalRef,
      sportId: `sport_${sportMeta.slug}`,
      competitionId: `comp_${evt.competition.slug}`,
      startTime: evt.startTime.toISOString(),
      status: evt.status,
      homeScore: evt.homeScore,
      awayScore: evt.awayScore,
      matchMinute: evt.matchMinute ?? null,
      period: evt.period ?? null,
      isFeatured: Boolean(evt.isFeatured),
      providerCode: evt.providerCode,
      providerRefs: evt.providerRefs ?? { [evt.providerCode]: evt.externalRef },
      oddsComparisonCount:
        uniqueBookmakers.size > 0
          ? uniqueBookmakers.size
          : snapshotMarkets.length > 0
            ? 1
            : 0,
      lastSyncedAt: syncedIso,
      isSimulated: false,
      statsJson: evt.statsJson ?? null,
      sport: {
        id: `sport_${sportMeta.slug}`,
        slug: sportMeta.slug,
        name: sportMeta.name,
        icon: sportMeta.icon,
        displayOrder: sportMeta.displayOrder,
      },
      competition: {
        id: `comp_${evt.competition.slug}`,
        slug: evt.competition.slug,
        name: evt.competition.name,
        country: evt.competition.country,
        region: evt.competition.region,
        isFeatured: Boolean(evt.competition.isFeatured),
      },
      homeTeam: {
        id: `team_${slugifyId(evt.homeTeamName)}`,
        name: evt.homeTeamName,
        shortName: makeShortName(evt.homeTeamName),
        logoUrl: evt.homeLogoUrl ?? null,
      },
      awayTeam: {
        id: `team_${slugifyId(evt.awayTeamName)}`,
        name: evt.awayTeamName,
        shortName: makeShortName(evt.awayTeamName),
        logoUrl: evt.awayLogoUrl ?? null,
      },
      markets: snapshotMarkets,
      _count: { markets: snapshotMarkets.length },
    };
  }

  async getLiveProviderSnapshot(opts?: {
    sportSlug?: string;
    date?: string;
  }): Promise<LiveSnapshotEvent[]> {
    const sportKey = opts?.sportSlug || 'all';
    const dateKey = opts?.date || 'default';
    const cacheKey = `live-snapshot:${sportKey}:${dateKey}`;
    const cached = this.cache.get<LiveSnapshotEvent[]>(cacheKey);
    if (cached) return cached;

    const existingFlight = this.inFlightSnapshots.get(cacheKey);
    if (existingFlight) return existingFlight;

    const loadPromise = (async () => {
      try {
        const activeProviders = this.providers.filter((p) => p.isConfigured());
        const settledResults = await Promise.allSettled(
          activeProviders.map(async (provider) => {
            const telemetry = this.getOrInitTelemetry(provider);
            telemetry.lastAttemptAt = new Date().toISOString();
            const res = await provider.fetchFixturesAndOdds(opts?.sportSlug, opts?.date);
            telemetry.lastLatencyMs = res.latencyMs;
            telemetry.lastHttpStatus = res.httpStatus ?? telemetry.lastHttpStatus;
            telemetry.rateLimitRemaining =
              res.rateLimitRemaining ?? telemetry.rateLimitRemaining;
            telemetry.rateLimitUsed = res.rateLimitUsed ?? telemetry.rateLimitUsed;
            telemetry.eventsLastFetched = res.events.length;
            if (res.error) {
              telemetry.lastError = res.error;
              telemetry.consecutiveErrors += 1;
              telemetry.failoverActive = true;
            } else {
              telemetry.lastError = null;
              telemetry.consecutiveErrors = 0;
              telemetry.lastSuccessAt = new Date().toISOString();
              telemetry.failoverActive = false;
            }
            return res;
          }),
        );

        const merged = new Map<string, MergedNormalizedEvent>();
        for (let idx = 0; idx < settledResults.length; idx += 1) {
          const result = settledResults[idx];
          const providerMeta = activeProviders[idx];
          if (result.status === 'rejected') {
            const msg =
              result.reason instanceof Error ? result.reason.message : String(result.reason);
            if (providerMeta) {
              const telemetry = this.getOrInitTelemetry(providerMeta);
              telemetry.lastError = msg;
              telemetry.consecutiveErrors += 1;
              telemetry.failoverActive = true;
            }
            this.logger.warn(`Provider fetch rejected: ${msg}`);
            continue;
          }
          if (result.value.error) {
            this.logger.warn(
              `Provider ${result.value.providerCode} returned error: ${result.value.error}`,
            );
          }

          for (const evt of result.value.events) {
            if (!evt.homeTeamName || !evt.awayTeamName) {
              this.pushMappingError('event', {
                eventRef: evt.externalRef,
                providerCode: evt.providerCode,
                reason: 'Missing home or away team name in normalized provider payload',
              });
              continue;
            }

            const dayKey = evt.startTime.toISOString().slice(0, 10);
            const dedupKey = `${evt.sportSlug}|${normalizeTeamMatchKey(
              evt.homeTeamName,
            )}|${normalizeTeamMatchKey(evt.awayTeamName)}|${dayKey}`;

            if (evt.rawPayload !== undefined) {
              this.recordRawProviderPayload({
                eventId: evt.externalRef,
                externalRef: evt.externalRef,
                providerCode: evt.providerCode,
                payload: evt.rawPayload,
              });
            }

            const existing = merged.get(dedupKey);
            if (!existing) {
              merged.set(dedupKey, {
                ...evt,
                providerRefs: { [evt.providerCode]: evt.externalRef },
                markets: evt.markets.map((m) => ({
                  ...m,
                  providerCode: m.providerCode ?? evt.providerCode,
                })),
              });
              continue;
            }

            existing.providerRefs = {
              ...(existing.providerRefs || { [existing.providerCode]: existing.externalRef }),
              [evt.providerCode]: evt.externalRef,
            };
            if (evt.rawPayload !== undefined) {
              this.recordRawProviderPayload({
                eventId: existing.externalRef,
                externalRef: evt.externalRef,
                providerCode: evt.providerCode,
                payload: evt.rawPayload,
              });
            }

            // Merge markets AND cross-provider bookmakerQuotes across feeds
            if (evt.markets.length > 0) {
              const marketMap = new Map(
                existing.markets.map((m) => [`${m.type}|${m.line ?? ''}|${m.name}`, m]),
              );
              for (const m of evt.markets) {
                if (!m.selections || m.selections.length === 0) {
                  this.pushMappingError('market', {
                    eventRef: evt.externalRef,
                    marketKey: m.providerMarketKey || m.type,
                    providerCode: evt.providerCode,
                    reason: `Market "${m.name}" returned zero outcomes`,
                  });
                }
                const mk = `${m.type}|${m.line ?? ''}|${m.name}`;
                const existingMarket = marketMap.get(mk);
                if (!existingMarket) {
                  const enrichedMarket: NormalizedMarket = {
                    ...m,
                    providerCode: m.providerCode ?? evt.providerCode,
                  };
                  marketMap.set(mk, enrichedMarket);
                  existing.markets.push(enrichedMarket);
                } else {
                  for (const sel of m.selections) {
                    const existingSel = existingMarket.selections.find(
                      (s) => s.code === sel.code,
                    );
                    if (existingSel) {
                      const incomingQuotes: BookmakerQuote[] =
                        sel.bookmakerQuotes && sel.bookmakerQuotes.length > 0
                          ? sel.bookmakerQuotes
                          : [
                              {
                                providerCode: evt.providerCode,
                                bookmaker: evt.providerCode,
                                oddsScaled: sel.oddsScaled,
                                updatedAt: new Date().toISOString(),
                              },
                            ];
                      const currentQuotes: BookmakerQuote[] = existingSel.bookmakerQuotes || [
                        {
                          providerCode: existing.providerCode,
                          bookmaker: existing.providerCode,
                          oddsScaled: existingSel.oddsScaled,
                          updatedAt: new Date().toISOString(),
                        },
                      ];
                      const seenBm = new Set(
                        currentQuotes.map((q) => `${q.providerCode}:${q.bookmaker ?? 'default'}`),
                      );
                      for (const q of incomingQuotes) {
                        const key = `${q.providerCode}:${q.bookmaker ?? 'default'}`;
                        if (!seenBm.has(key)) {
                          seenBm.add(key);
                          currentQuotes.push(q);
                        }
                      }
                      existingSel.bookmakerQuotes = currentQuotes;
                    }
                  }
                }
              }
            }
            if (!existing.homeLogoUrl && evt.homeLogoUrl) existing.homeLogoUrl = evt.homeLogoUrl;
            if (!existing.awayLogoUrl && evt.awayLogoUrl) existing.awayLogoUrl = evt.awayLogoUrl;
            if (!existing.statsJson && evt.statsJson) existing.statsJson = evt.statsJson;
            if (evt.status === 'LIVE' && existing.status !== 'LIVE') {
              existing.status = 'LIVE';
              existing.homeScore = evt.homeScore;
              existing.awayScore = evt.awayScore;
              existing.matchMinute = evt.matchMinute ?? existing.matchMinute;
              existing.period = evt.period ?? existing.period;
            } else if (
              existing.status === 'LIVE' &&
              evt.status === 'LIVE' &&
              evt.matchMinute !== null &&
              evt.matchMinute !== undefined
            ) {
              existing.homeScore = evt.homeScore;
              existing.awayScore = evt.awayScore;
              existing.matchMinute = evt.matchMinute;
              existing.period = evt.period ?? existing.period;
            }
          }
        }

        const snapshots = Array.from(merged.values()).map((e) => this.toSnapshotEvent(e));
        if (snapshots.length > 0) {
          this.lastSuccessfulSyncAt = new Date().toISOString();
        }
        const ttlMs = snapshots.length === 0 ? 5_000 : opts?.sportSlug || opts?.date ? 30_000 : 60_000;
        this.cache.set(cacheKey, snapshots, ttlMs);
        return snapshots;
      } finally {
        this.inFlightSnapshots.delete(cacheKey);
      }
    })();

    this.inFlightSnapshots.set(cacheKey, loadPromise);
    return loadPromise;
  }

  async findLiveSnapshotEventById(id: string): Promise<LiveSnapshotEvent | null> {
    const defaultCached = this.cache.get<LiveSnapshotEvent[]>('live-snapshot:all:default');
    const inCached = defaultCached?.find((e) => e.id === id || e.externalRef === id);
    if (inCached) return inCached;

    const fullSnapshot = await this.getLiveProviderSnapshot();
    return fullSnapshot.find((e) => e.id === id || e.externalRef === id) || null;
  }

  async ensureFreshDbSync(sportSlug?: string): Promise<void> {
    const key = sportSlug || 'all';
    const last = this.lastDbSyncByKey.get(key) || 0;
    if (Date.now() - last < 90_000) return;

    const existing = this.dbSyncInFlight.get(key);
    if (existing) return existing;

    const promise = (async () => {
      try {
        await this.syncAllProviders(sportSlug);
        this.lastDbSyncByKey.set(key, Date.now());
      } catch (err) {
        this.logger.warn(
          `On-demand provider DB sync failed (${key}): ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      } finally {
        this.dbSyncInFlight.delete(key);
      }
    })();

    this.dbSyncInFlight.set(key, promise);
    return promise;
  }

  async checkProvidersHealth(): Promise<ProviderHealthStatus[]> {
    const statuses: ProviderHealthStatus[] = [];
    for (const provider of this.providers) {
      const status = await provider.checkHealth();
      statuses.push(status);
      await this.prisma.providerHealthLog
        .create({
          data: {
            providerCode: status.providerCode,
            operation: 'HEALTH_CHECK',
            status: !status.configured ? 'UNCONFIGURED' : status.ok ? 'OK' : 'ERROR',
            httpStatus: status.httpStatus ?? null,
            latencyMs: status.latencyMs ?? null,
            errorMessage: status.ok ? null : status.message,
          },
        })
        .catch(() => {});
    }
    return statuses;
  }

  async getProvidersSummary() {
    const sources = await this.prisma.sportsDataSource
      .findMany({
        orderBy: { createdAt: 'asc' },
      })
      .catch(() => []);
    const recentLogs = await this.prisma.providerHealthLog
      .findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
      })
      .catch(() => []);

    const configuredProviders = this.providers
      .filter((p) => p.isConfigured())
      .map((p) => ({ code: p.code, name: p.name }));

    return {
      configuredCount: configuredProviders.length,
      configuredProviders,
      availableAdapters: this.providers.map((p) => ({
        code: p.code,
        name: p.name,
        configured: p.isConfigured(),
      })),
      sources,
      recentLogs,
    };
  }

  async syncAllProviders(sportSlug?: string) {
    const summary: Array<{
      providerCode: string;
      configured: boolean;
      eventsSynced: number;
      oddsSynced: number;
      error?: string;
    }> = [];

    for (const provider of this.providers) {
      if (!provider.isConfigured()) {
        await this.prisma.providerHealthLog.create({
          data: {
            providerCode: provider.code,
            operation: 'SYNC_FIXTURES_AND_ODDS',
            status: 'UNCONFIGURED',
            errorMessage: `${provider.code} API key is not configured.`,
          },
        });
        summary.push({
          providerCode: provider.code,
          configured: false,
          eventsSynced: 0,
          oddsSynced: 0,
          error: 'Provider credentials not configured',
        });
        continue;
      }

      const res = await provider.fetchFixturesAndOdds(sportSlug);
      let eventsSynced = 0;
      let oddsSynced = 0;

      for (const evt of res.events) {
        const synced = await this.upsertNormalizedEvent(evt);
        if (synced.upserted) eventsSynced += 1;
        oddsSynced += synced.oddsUpdated;
      }

      await this.prisma.sportsDataSource
        .upsert({
          where: { code: provider.code },
          update: {
            lastSyncAt: new Date(),
            isActive: true,
            priority: provider.priority,
            role: provider.role,
          },
          create: {
            code: provider.code,
            name: provider.name,
            isActive: true,
            priority: provider.priority,
            role: provider.role,
            lastSyncAt: new Date(),
          },
        })
        .catch(() => {});

      await this.prisma.providerHealthLog.create({
        data: {
          providerCode: provider.code,
          operation: 'SYNC_FIXTURES_AND_ODDS',
          status: res.error ? 'ERROR' : 'OK',
          httpStatus: res.httpStatus ?? null,
          latencyMs: res.latencyMs,
          eventsSynced,
          oddsSynced,
          errorMessage: res.error ?? null,
        },
      });

      summary.push({
        providerCode: provider.code,
        configured: true,
        eventsSynced,
        oddsSynced,
        error: res.error,
      });
    }

    this.cache.invalidatePrefix('events:');
    this.cache.invalidatePrefix('sports:');
    return summary;
  }

  private async upsertNormalizedEvent(
    evt: NormalizedEvent,
  ): Promise<{ upserted: boolean; oddsUpdated: number }> {
    const sport = await this.prisma.sport.upsert({
      where: { slug: evt.sportSlug },
      update: {},
      create: {
        slug: evt.sportSlug,
        name: evt.sportSlug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' '),
        displayOrder: 50,
      },
    });

    const competition = await this.prisma.competition.upsert({
      where: { slug: evt.competition.slug },
      update: {
        region: evt.competition.region,
        externalKey: evt.competition.externalKey,
      },
      create: {
        sportId: sport.id,
        slug: evt.competition.slug,
        name: evt.competition.name,
        country: evt.competition.country,
        region: evt.competition.region,
        externalKey: evt.competition.externalKey,
        isFeatured: Boolean(evt.competition.isFeatured),
      },
    });

    const homeTeam = await this.prisma.team.upsert({
      where: { name: evt.homeTeamName },
      update: evt.homeLogoUrl ? { logoUrl: evt.homeLogoUrl } : {},
      create: {
        name: evt.homeTeamName,
        shortName: makeShortName(evt.homeTeamName),
        country: evt.competition.country,
        logoUrl: evt.homeLogoUrl ?? null,
      },
    });

    const awayTeam = await this.prisma.team.upsert({
      where: { name: evt.awayTeamName },
      update: evt.awayLogoUrl ? { logoUrl: evt.awayLogoUrl } : {},
      create: {
        name: evt.awayTeamName,
        shortName: makeShortName(evt.awayTeamName),
        country: evt.competition.country,
        logoUrl: evt.awayLogoUrl ?? null,
      },
    });

    const dbEvent = await this.prisma.event.upsert({
      where: { externalRef: evt.externalRef },
      update: {
        startTime: evt.startTime,
        status: evt.status,
        homeScore: evt.homeScore,
        awayScore: evt.awayScore,
        matchMinute: evt.matchMinute ?? null,
        period: evt.period ?? null,
        providerCode: evt.providerCode,
        lastSyncedAt: new Date(),
        isSimulated: false,
      },
      create: {
        externalRef: evt.externalRef,
        sportId: sport.id,
        competitionId: competition.id,
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        startTime: evt.startTime,
        status: evt.status,
        homeScore: evt.homeScore,
        awayScore: evt.awayScore,
        matchMinute: evt.matchMinute ?? null,
        period: evt.period ?? null,
        isFeatured: Boolean(evt.isFeatured),
        providerCode: evt.providerCode,
        lastSyncedAt: new Date(),
        isSimulated: false,
      },
    });

    this.realtime.emitMatchScore({
      eventId: dbEvent.id,
      homeScore: dbEvent.homeScore,
      awayScore: dbEvent.awayScore,
      matchMinute: dbEvent.matchMinute,
      period: dbEvent.period,
      status: dbEvent.status,
    });

    if (
      evt.status === 'POSTPONED' ||
      evt.status === 'CANCELLED' ||
      evt.status === 'ABANDONED' ||
      evt.status === 'FINISHED'
    ) {
      await this.prisma.market.updateMany({
        where: { eventId: dbEvent.id, status: 'OPEN' },
        data: { status: 'SUSPENDED' },
      });
    }

    let oddsUpdated = 0;
    let availableOutcomesTotal = 0;
    let importedOutcomesTotal = 0;
    let missingOddsMarkets = 0;
    let suspendedMarkets = 0;

    await this.prisma.providerEvent
      .upsert({
        where: {
          providerCode_providerEventId: {
            providerCode: evt.providerCode.slice(0, 64),
            providerEventId: evt.externalRef.slice(0, 128),
          },
        },
        update: {
          eventId: dbEvent.id,
          sportSlug: evt.sportSlug.slice(0, 64),
          leagueName: evt.competition.name,
          homeTeamName: evt.homeTeamName,
          awayTeamName: evt.awayTeamName,
          startTime: evt.startTime,
          mappingStatus: 'MAPPED',
          mappingError: null,
          rawPayloadJson: evt.rawPayload ? JSON.stringify(evt.rawPayload).slice(0, 50_000) : null,
          lastSyncedAt: new Date(),
        },
        create: {
          providerCode: evt.providerCode.slice(0, 64),
          providerEventId: evt.externalRef.slice(0, 128),
          eventId: dbEvent.id,
          sportSlug: evt.sportSlug.slice(0, 64),
          leagueName: evt.competition.name,
          homeTeamName: evt.homeTeamName,
          awayTeamName: evt.awayTeamName,
          startTime: evt.startTime,
          mappingStatus: 'MAPPED',
          rawPayloadJson: evt.rawPayload ? JSON.stringify(evt.rawPayload).slice(0, 50_000) : null,
          lastSyncedAt: new Date(),
        },
      })
      .catch(() => {});

    for (const m of evt.markets) {
      const mCategory = m.category || getMarketCategory(m.type);
      const now = new Date();
      const validSelections = m.selections.filter(
        (s) => Number.isFinite(s.oddsScaled) && s.oddsScaled > 100,
      );
      availableOutcomesTotal += m.selections.length;
      importedOutcomesTotal += validSelections.length;
      if (validSelections.length < m.selections.length || m.selections.length === 0) {
        missingOddsMarkets += 1;
      }
      if ((m.status || 'OPEN') !== 'OPEN') {
        suspendedMarkets += 1;
      }
      if (m.providerMarketKey) {
        await this.prisma.providerMarketMapping
          .upsert({
            where: {
              providerCode_providerMarketKey_sportSlug: {
                providerCode: evt.providerCode,
                providerMarketKey: m.providerMarketKey.slice(0, 96),
                sportSlug: evt.sportSlug.slice(0, 64),
              },
            },
            update: {
              providerMarketName: m.name,
              iczMarketType: m.type,
              category: mCategory,
              lastSeenAt: now,
            },
            create: {
              providerCode: evt.providerCode.slice(0, 64),
              providerMarketKey: m.providerMarketKey.slice(0, 96),
              providerMarketName: m.name,
              sportSlug: evt.sportSlug.slice(0, 64),
              iczMarketType: m.type,
              category: mCategory,
              isAutoDiscovered: true,
              isEnabled: true,
              lastSeenAt: now,
            },
          })
          .catch(() => {});
      }

      const providerMktId = (
        m.providerMarketId ||
        `${evt.externalRef}_${m.providerMarketKey || m.type}_${m.line ?? 'main'}`
      ).slice(0, 160);
      await this.prisma.providerMarket
        .upsert({
          where: {
            providerCode_providerMarketId: {
              providerCode: (m.providerCode || evt.providerCode).slice(0, 64),
              providerMarketId: providerMktId,
            },
          },
          update: {
            providerEventRef: evt.externalRef.slice(0, 160),
            eventId: dbEvent.id,
            providerMarketKey: (m.providerMarketKey || m.type).slice(0, 96),
            providerMarketName: m.name,
            category: mCategory,
            line: m.line ?? null,
            outcomesCount: m.selections.length,
            importedOutcomesCount: validSelections.length,
            missingOddsCount: m.selections.length - validSelections.length,
            status: m.status || 'OPEN',
            lastSyncedAt: now,
          },
          create: {
            providerCode: (m.providerCode || evt.providerCode).slice(0, 64),
            providerMarketId: providerMktId,
            providerEventRef: evt.externalRef.slice(0, 160),
            eventId: dbEvent.id,
            providerMarketKey: (m.providerMarketKey || m.type).slice(0, 96),
            providerMarketName: m.name,
            category: mCategory,
            line: m.line ?? null,
            outcomesCount: m.selections.length,
            importedOutcomesCount: validSelections.length,
            missingOddsCount: m.selections.length - validSelections.length,
            status: m.status || 'OPEN',
            lastSyncedAt: now,
          },
        })
        .catch(() => {});

      let existingMarket = await this.prisma.market.findFirst({
        where: {
          eventId: dbEvent.id,
          type: m.type,
          line: m.line ?? null,
          name: m.name,
        },
        include: { selections: true },
      });

      if (!existingMarket) {
        existingMarket = await this.prisma.market.create({
          data: {
            eventId: dbEvent.id,
            type: m.type,
            category: mCategory,
            name: m.name,
            line: m.line ?? null,
            status: m.status || 'OPEN',
            isMain: m.isMain,
            providerMarketId: m.providerMarketId ?? null,
            providerCode: evt.providerCode,
            lastOddsUpdatedAt: now,
            selections: {
              create: m.selections.map((s) => ({
                code: s.code,
                name: s.name,
                oddsScaled: s.oddsScaled,
                status: s.status || 'ACTIVE',
                providerRef: evt.providerCode,
                providerSelectionId: s.providerSelectionId ?? null,
              })),
            },
          },
          include: { selections: true },
        });
        oddsUpdated += existingMarket.selections.length;
      } else {
        await this.prisma.market.update({
          where: { id: existingMarket.id },
          data: {
            category: mCategory,
            lastOddsUpdatedAt: now,
            ...(m.providerMarketId ? { providerMarketId: m.providerMarketId } : {}),
            providerCode: evt.providerCode,
          },
        });
        for (const s of m.selections) {
          const existingSel = existingMarket.selections.find((x) => x.code === s.code);
          if (!existingSel) {
            await this.prisma.selection.create({
              data: {
                marketId: existingMarket.id,
                code: s.code,
                name: s.name,
                oddsScaled: s.oddsScaled,
                status: s.status || 'ACTIVE',
                providerRef: evt.providerCode,
                providerSelectionId: s.providerSelectionId ?? null,
              },
            });
            oddsUpdated += 1;
          } else if (existingSel.oddsScaled !== s.oddsScaled) {
            await this.prisma.selection.update({
              where: { id: existingSel.id },
              data: {
                previousOddsScaled: existingSel.oddsScaled,
                oddsScaled: s.oddsScaled,
                providerRef: evt.providerCode,
                ...(s.providerSelectionId ? { providerSelectionId: s.providerSelectionId } : {}),
              },
            });
            await this.prisma.oddsHistory.create({
              data: {
                selectionId: existingSel.id,
                previousOddsScaled: existingSel.oddsScaled,
                newOddsScaled: s.oddsScaled,
                providerRef: evt.providerCode,
                reason: `Synced from ${evt.providerCode}`,
              },
            });
            this.realtime.emitOddsUpdated({
              eventId: dbEvent.id,
              marketId: existingMarket.id,
              selectionId: existingSel.id,
              previousOddsScaled: existingSel.oddsScaled,
              newOddsScaled: s.oddsScaled,
              timestamp: now.toISOString(),
            });
            oddsUpdated += 1;
          }
        }
      }
    }

    await this.prisma.marketAvailabilitySnapshot
      .create({
        data: {
          eventId: dbEvent.id,
          providerCode: evt.providerCode.slice(0, 64),
          availableMarketsCount: evt.markets.length,
          importedMarketsCount: evt.markets.length,
          availableOutcomesCount: availableOutcomesTotal,
          importedOutcomesCount: importedOutcomesTotal,
          missingOddsMarketsCount: missingOddsMarkets,
          unsupportedMarketsCount: 0,
          suspendedMarketsCount: suspendedMarkets,
        },
      })
      .catch(() => {});

    this.logger.debug(`Synced ${evt.homeTeamName} vs ${evt.awayTeamName} (${oddsUpdated} odds updates)`);
    return { upserted: true, oddsUpdated };
  }

  getProviderEvaluationMatrix(): Array<{
    code: string;
    name: string;
    priority: number;
    role: ProviderRole;
    configured: boolean;
    capabilities: ProviderCapabilities;
    telemetry: ProviderRuntimeTelemetry;
  }> {
    return this.providers.map((p) => ({
      code: p.code,
      name: p.name,
      priority: p.priority,
      role: p.role,
      configured: p.isConfigured(),
      capabilities: p.getCapabilities(),
      telemetry: this.getOrInitTelemetry(p),
    }));
  }

  async getRawProviderPayload(eventId: string) {
    const matches = Array.from(this.rawProviderPayloads.values()).filter(
      (entry) =>
        entry.eventId === eventId ||
        entry.externalRef === eventId ||
        entry.key.startsWith(`${eventId}::`),
    );

    const dbProviderEvents = await this.prisma.providerEvent
      .findMany({
        where: { OR: [{ eventId }, { providerEventId: eventId }] },
        take: 10,
      })
      .catch(() => []);

    const dbProviderMarkets = await this.prisma.providerMarket
      .findMany({
        where: { OR: [{ eventId }, { providerEventRef: eventId }] },
        take: 50,
      })
      .catch(() => []);

    const evtSnapshot = await this.findLiveSnapshotEventById(eventId).catch(() => null);

    return {
      found: matches.length > 0 || dbProviderEvents.length > 0 || Boolean(evtSnapshot),
      eventId,
      match: evtSnapshot
        ? `${evtSnapshot.homeTeam.name} vs ${evtSnapshot.awayTeam.name}`
        : dbProviderEvents[0]
          ? `${dbProviderEvents[0].homeTeamName} vs ${dbProviderEvents[0].awayTeamName}`
          : null,
      providerRefs: evtSnapshot?.providerRefs ?? null,
      inMemoryPayloads: matches,
      dbProviderEvents: dbProviderEvents.map((row) => ({
        providerCode: row.providerCode,
        providerEventId: row.providerEventId,
        mappingStatus: row.mappingStatus,
        mappingError: row.mappingError,
        lastSyncedAt: row.lastSyncedAt,
        rawPayload: row.rawPayloadJson ? JSON.parse(row.rawPayloadJson) : null,
      })),
      dbProviderMarketsCount: dbProviderMarkets.length,
      dbProviderMarketsSummary: dbProviderMarkets.slice(0, 25).map((m) => ({
        providerCode: m.providerCode,
        providerMarketKey: m.providerMarketKey,
        providerMarketName: m.providerMarketName,
        outcomesCount: m.outcomesCount,
        importedOutcomesCount: m.importedOutcomesCount,
        missingOddsCount: m.missingOddsCount,
        status: m.status,
      })),
    };
  }

  async loadEventExtendedMarketsIfAvailable(evt: LiveSnapshotEvent): Promise<LiveSnapshotEvent> {
    const cachedExt = this.extendedMarketsCache.get(evt.id);
    let extraMarkets: NormalizedMarket[] = [];

    if (cachedExt && Date.now() - cachedExt.fetchedAt < 120_000) {
      extraMarkets = cachedExt.markets;
    } else {
      for (const provider of this.providers) {
        if (!provider.isConfigured() || !provider.fetchEventExtendedMarkets) continue;
        const ref = evt.providerRefs?.[provider.code] || (evt.providerCode === provider.code ? evt.externalRef : null);
        if (!ref) continue;
        const fetched = await provider
          .fetchEventExtendedMarkets(ref, evt.sport.slug)
          .catch(() => []);
        if (fetched.length > 0) {
          extraMarkets.push(...fetched);
        }
      }
      if (extraMarkets.length > 0) {
        if (this.extendedMarketsCache.size >= 200) {
          const oldest = this.extendedMarketsCache.keys().next().value;
          if (oldest) this.extendedMarketsCache.delete(oldest);
        }
        this.extendedMarketsCache.set(evt.id, {
          fetchedAt: Date.now(),
          markets: extraMarkets,
        });
      }
    }

    if (extraMarkets.length === 0) return evt;

    const existingKeys = new Set(evt.markets.map((m) => `${m.type}|${m.line ?? ''}|${m.name}`));
    const mergedMarkets = [...evt.markets];
    const nowIso = new Date().toISOString();

    extraMarkets.forEach((m, idx) => {
      const mk = `${m.type}|${m.line ?? ''}|${m.name}`;
      if (existingKeys.has(mk)) return;
      existingKeys.add(mk);
      const marketId = `${evt.id}_ext_${idx}_${m.type}`;
      mergedMarkets.push({
        id: marketId,
        eventId: evt.id,
        type: m.type,
        category: m.category || getMarketCategory(m.type),
        name: m.name,
        line: m.line ?? null,
        status: m.status || 'OPEN',
        isMain: m.isMain,
        providerMarketId: m.providerMarketId ?? null,
        providerCode: m.providerCode ?? evt.providerCode,
        lastOddsUpdatedAt: nowIso,
        selections: m.selections.map((s) => ({
          id: `${marketId}_sel_${s.code}`,
          marketId,
          code: s.code,
          name: s.name,
          oddsScaled: s.oddsScaled,
          previousOddsScaled: null,
          status: s.status || 'ACTIVE',
          providerCode: m.providerCode ?? evt.providerCode,
          providerSelectionId: s.providerSelectionId ?? null,
          bookmakerQuotes: s.bookmakerQuotes,
        })),
      });
    });

    return {
      ...evt,
      markets: mergedMarkets,
      _count: { markets: mergedMarkets.length },
    };
  }

  async suspendEventMarkets(eventId: string, reason = 'Manual operator suspension', providerCode?: string) {
    let dbUpdated = 0;
    const res = await this.prisma.market
      .updateMany({
        where: {
          eventId,
          ...(providerCode ? { providerCode } : {}),
          status: 'OPEN',
        },
        data: { status: 'SUSPENDED' },
      })
      .catch(() => ({ count: 0 }));
    dbUpdated = res.count;

    const snapshot = this.cache.get<LiveSnapshotEvent[]>('live-snapshot:all:default');
    let snapshotUpdated = 0;
    if (snapshot) {
      for (const evt of snapshot) {
        if (evt.id === eventId || evt.externalRef === eventId) {
          for (const m of evt.markets) {
            if (!providerCode || m.providerCode === providerCode) {
              m.status = 'SUSPENDED';
              snapshotUpdated += 1;
            }
          }
        }
      }
    }

    this.realtime.emitMarketStatus({ eventId, marketId: 'ALL', status: 'SUSPENDED' });
    this.cache.invalidatePrefix('events:');
    return {
      eventId,
      status: 'SUSPENDED',
      reason,
      dbMarketsUpdated: dbUpdated,
      snapshotMarketsUpdated: snapshotUpdated,
    };
  }

  async reopenEventMarkets(eventId: string, providerCode?: string) {
    let dbUpdated = 0;
    const res = await this.prisma.market
      .updateMany({
        where: {
          eventId,
          ...(providerCode ? { providerCode } : {}),
          status: 'SUSPENDED',
        },
        data: { status: 'OPEN' },
      })
      .catch(() => ({ count: 0 }));
    dbUpdated = res.count;

    const snapshot = this.cache.get<LiveSnapshotEvent[]>('live-snapshot:all:default');
    let snapshotUpdated = 0;
    if (snapshot) {
      const nowIso = new Date().toISOString();
      for (const evt of snapshot) {
        if (evt.id === eventId || evt.externalRef === eventId) {
          for (const m of evt.markets) {
            if (!providerCode || m.providerCode === providerCode) {
              m.status = 'OPEN';
              m.lastOddsUpdatedAt = nowIso;
              snapshotUpdated += 1;
            }
          }
        }
      }
    }

    this.realtime.emitMarketStatus({ eventId, marketId: 'ALL', status: 'OPEN' });
    this.cache.invalidatePrefix('events:');
    return {
      eventId,
      status: 'OPEN',
      dbMarketsUpdated: dbUpdated,
      snapshotMarketsUpdated: snapshotUpdated,
    };
  }

  async getMarketCompletenessReport(sportSlug?: string) {
    const events = await this.getLiveProviderSnapshot(sportSlug ? { sportSlug } : undefined);
    const totalEvents = events.length;
    let eventsWithMarkets = 0;
    let eventsWithoutMarkets = 0;
    let totalMarkets = 0;
    let availableOutcomesCount = 0;
    let importedOutcomesCount = 0;
    let marketsWithMissingOutcomes = 0;
    let marketsWithInvalidOdds = 0;
    let suspendedMarketsCount = 0;

    const availableByType = new Map<string, { marketType: string; category: string; count: number }>();

    for (const evt of events) {
      if (evt.markets.length > 0) eventsWithMarkets += 1;
      else eventsWithoutMarkets += 1;

      for (const m of evt.markets) {
        totalMarkets += 1;
        if (m.status !== 'OPEN') suspendedMarketsCount += 1;
        const sels = m.selections || [];
        availableOutcomesCount += sels.length;
        const validSels = sels.filter(
          (s) => Number.isFinite(s.oddsScaled) && s.oddsScaled > 100,
        );
        importedOutcomesCount += validSels.length;
        if (sels.length < 2) marketsWithMissingOutcomes += 1;
        if (validSels.length < sels.length) {
          marketsWithInvalidOdds += 1;
        }
        const entry = availableByType.get(m.type) || {
          marketType: m.type,
          category: m.category || getMarketCategory(m.type),
          count: 0,
        };
        entry.count += 1;
        availableByType.set(m.type, entry);
      }
    }

    const expectedTemplates = sportSlug
      ? DEFAULT_MARKET_TEMPLATES.filter((t) => t.sportSlugs.includes(sportSlug))
      : DEFAULT_MARKET_TEMPLATES;

    const missingExpectedMarketTypes = expectedTemplates
      .filter((t) => !availableByType.has(t.marketType))
      .map((t) => ({
        marketType: t.marketType,
        label: t.label,
        category: t.category,
        reason:
          (process.env.SPORTRADAR_UOF_ACCESS_TOKEN || '').trim() ||
          (process.env.GENIUS_SPORTS_CLIENT_ID || '').trim() ||
          (process.env.THE_ODDS_API_KEY || '').trim() ||
          (process.env.API_SPORTS_KEY || '').trim()
            ? 'Bookmaker/provider payload did not emit this market for active fixtures'
            : 'Supplied when THE_ODDS_API_KEY, API_SPORTS_KEY, SPORTRADAR_UOF_ACCESS_TOKEN, or GENIUS_SPORTS credentials are configured',
      }));

    const providerStatuses = this.providers.map((p) => {
      const t = this.getOrInitTelemetry(p);
      return {
        code: p.code,
        name: p.name,
        priority: p.priority,
        role: p.role,
        configured: p.isConfigured(),
        failoverActive: t.failoverActive,
        consecutiveErrors: t.consecutiveErrors,
        lastError: t.lastError,
        rateLimitRemaining: t.rateLimitRemaining,
      };
    });

    const providerApiErrors = Array.from(this.providerRuntimeTelemetry.values())
      .filter((t) => Boolean(t.lastError))
      .map((t) => ({
        providerCode: t.providerCode,
        error: t.lastError,
        consecutiveErrors: t.consecutiveErrors,
        lastAttemptAt: t.lastAttemptAt,
      }));

    return {
      sportSlug: sportSlug || 'all',
      totalEvents,
      eventsWithMarkets,
      eventsWithoutMarkets,
      totalMarkets,
      availableMarketsCount: totalMarkets,
      importedMarketsCount: totalMarkets - marketsWithInvalidOdds,
      availableOutcomesCount,
      importedOutcomesCount,
      marketsMissingOddsCount: marketsWithInvalidOdds,
      unsupportedMarketsCount: missingExpectedMarketTypes.length,
      averageMarketsPerEvent:
        totalEvents > 0 ? Math.round((totalMarkets / totalEvents) * 100) / 100 : 0,
      availableMarketTypes: Array.from(availableByType.values()).sort((a, b) => b.count - a.count),
      missingExpectedMarketTypes,
      marketsWithMissingOutcomes,
      marketsWithInvalidOdds,
      suspendedMarketsCount,
      providerApiErrors,
      eventMappingErrors: this.eventMappingErrors.slice(-20),
      marketMappingErrors: this.marketMappingErrors.slice(-20),
      providerEvaluationMatrix: this.getProviderEvaluationMatrix(),
      lastSuccessfulSyncAt: this.lastSuccessfulSyncAt,
      providers: providerStatuses,
    };
  }

  async getEventMarketDiagnostics(eventId: string) {
    const evt = await this.findLiveSnapshotEventById(eventId);
    if (!evt) {
      return {
        found: false,
        eventId,
        message: 'Event not found in active live provider snapshot',
      };
    }

    const expectedForSport = DEFAULT_MARKET_TEMPLATES.filter((t) =>
      t.sportSlugs.includes(evt.sport.slug),
    );
    const presentTypes = new Set(evt.markets.map((m) => m.type));
    const missingTypes = expectedForSport
      .filter((t) => !presentTypes.has(t.marketType))
      .map((t) => ({
        marketType: t.marketType,
        label: t.label,
        category: t.category,
        reason:
          (process.env.THE_ODDS_API_KEY || '').trim() || (process.env.API_SPORTS_KEY || '').trim()
            ? 'Bookmaker did not supply lines for this event'
            : 'Requires THE_ODDS_API_KEY / API_SPORTS_KEY for extended bookmaker props',
      }));

    return {
      found: true,
      eventId: evt.id,
      match: `${evt.homeTeam.name} vs ${evt.awayTeam.name}`,
      sportSlug: evt.sport.slug,
      providerCode: evt.providerCode,
      lastSyncedAt: evt.lastSyncedAt,
      availableMarketsCount: evt.markets.length,
      availableMarkets: evt.markets.map((m) => ({
        id: m.id,
        type: m.type,
        category: m.category,
        name: m.name,
        line: m.line,
        status: m.status,
        selectionCount: m.selections.length,
        hasValidOdds: m.selections.every((s) => s.oddsScaled > 100),
      })),
      missingExpectedMarkets: missingTypes,
    };
  }
}
