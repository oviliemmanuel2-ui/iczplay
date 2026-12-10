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
  ISportsDataProvider,
  NormalizedEvent,
  ProviderHealthStatus,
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

@Injectable()
export class SportsSyncService {
  private readonly logger = new Logger(SportsSyncService.name);
  private readonly providers: ISportsDataProvider[] = [
    new TheOddsApiAdapter(),
    new ApiSportsAdapter(),
    new EspnPublicSportsAdapter(),
  ];
  private readonly inFlightSnapshots = new Map<string, Promise<LiveSnapshotEvent[]>>();
  private readonly dbSyncInFlight = new Map<string, Promise<void>>();
  private readonly lastDbSyncByKey = new Map<string, number>();
  private readonly previousOddsBySelectionId = new Map<string, number>();
  private lastSuccessfulSyncAt: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly realtime: RealtimeGateway,
  ) {}

  getRegisteredProviders(): ISportsDataProvider[] {
    return this.providers;
  }

  private toSnapshotEvent(evt: NormalizedEvent): LiveSnapshotEvent {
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
      markets: evt.markets.map((m, mIdx) => {
        const marketId = `${eventId}_mkt_${mIdx}_${m.type}`;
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
          providerCode: evt.providerCode,
          lastOddsUpdatedAt: syncedIso,
          selections: m.selections.map((s) => {
            const selId = `${marketId}_sel_${s.code}`;
            const prev = this.previousOddsBySelectionId.get(selId) ?? null;
            this.previousOddsBySelectionId.set(selId, s.oddsScaled);
            return {
              id: selId,
              marketId,
              code: s.code,
              name: s.name,
              oddsScaled: s.oddsScaled,
              previousOddsScaled: prev && prev !== s.oddsScaled ? prev : null,
              status: s.status || 'ACTIVE',
            };
          }),
        };
      }),
      _count: { markets: evt.markets.length },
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
          activeProviders.map((provider) =>
            provider.fetchFixturesAndOdds(opts?.sportSlug, opts?.date),
          ),
        );

        const merged = new Map<string, NormalizedEvent>();
        for (const result of settledResults) {
          if (result.status === 'rejected') {
            this.logger.warn(
              `Provider fetch rejected: ${
                result.reason instanceof Error ? result.reason.message : String(result.reason)
              }`,
            );
            continue;
          }
          if (result.value.error) {
            this.logger.warn(
              `Provider ${result.value.providerCode} returned error: ${result.value.error}`,
            );
          }

          for (const evt of result.value.events) {
            const dayKey = evt.startTime.toISOString().slice(0, 10);
            const dedupKey = `${evt.sportSlug}|${normalizeTeamMatchKey(
              evt.homeTeamName,
            )}|${normalizeTeamMatchKey(evt.awayTeamName)}|${dayKey}`;

            const existing = merged.get(dedupKey);
            if (!existing) {
              merged.set(dedupKey, evt);
              continue;
            }

            // Merge markets across providers so secondary feeds supplement primary markets
            if (evt.markets.length > 0) {
              const existingKeys = new Set(
                existing.markets.map((m) => `${m.type}|${m.line ?? ''}|${m.name}`),
              );
              for (const m of evt.markets) {
                const mk = `${m.type}|${m.line ?? ''}|${m.name}`;
                if (!existingKeys.has(mk)) {
                  existingKeys.add(mk);
                  existing.markets.push(m);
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

      await this.prisma.sportsDataSource.upsert({
        where: { code: provider.code },
        update: { lastSyncAt: new Date(), isActive: true },
        create: {
          code: provider.code,
          name: provider.name,
          isActive: true,
          lastSyncAt: new Date(),
        },
      });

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

    for (const m of evt.markets) {
      const mCategory = m.category || getMarketCategory(m.type);
      const now = new Date();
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

    this.logger.debug(`Synced ${evt.homeTeamName} vs ${evt.awayTeamName} (${oddsUpdated} odds updates)`);
    return { upserted: true, oddsUpdated };
  }

  async getMarketCompletenessReport(sportSlug?: string) {
    const events = await this.getLiveProviderSnapshot(sportSlug ? { sportSlug } : undefined);
    const totalEvents = events.length;
    let eventsWithMarkets = 0;
    let eventsWithoutMarkets = 0;
    let totalMarkets = 0;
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
        if (!m.selections || m.selections.length < 2) marketsWithMissingOutcomes += 1;
        if ((m.selections || []).some((s) => !Number.isFinite(s.oddsScaled) || s.oddsScaled <= 100)) {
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
          (process.env.THE_ODDS_API_KEY || '').trim() || (process.env.API_SPORTS_KEY || '').trim()
            ? 'Not supplied in current fixture bookmaker payload'
            : 'Supplied when THE_ODDS_API_KEY and/or API_SPORTS_KEY is configured',
      }));

    const providerStatuses = this.providers.map((p) => ({
      code: p.code,
      name: p.name,
      configured: p.isConfigured(),
    }));

    return {
      sportSlug: sportSlug || 'all',
      totalEvents,
      eventsWithMarkets,
      eventsWithoutMarkets,
      totalMarkets,
      averageMarketsPerEvent:
        totalEvents > 0 ? Math.round((totalMarkets / totalEvents) * 100) / 100 : 0,
      availableMarketTypes: Array.from(availableByType.values()).sort((a, b) => b.count - a.count),
      missingExpectedMarketTypes,
      marketsWithMissingOutcomes,
      marketsWithInvalidOdds,
      suspendedMarketsCount,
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
