import { Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  DEFAULT_MARKET_TEMPLATES,
  INTERNATIONAL_SPORTS_CATALOG,
  MarketTemplateDefinition,
  getMarketCategory,
} from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../common/cache.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { isDatabaseUnavailableError } from '../common/prisma-exception.filter';
import { LiveSnapshotEvent, SportsSyncService } from './sports-sync.service';

@Injectable()
export class SportsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SportsService.name);
  private liveTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly realtime: RealtimeGateway,
    private readonly sportsSync: SportsSyncService,
  ) {}

  async checkDatabaseStatus(): Promise<{ connected: boolean; message: string | null }> {
    try {
      await this.prisma.$queryRawUnsafe('SELECT 1');
      return { connected: true, message: null };
    } catch (err) {
      return {
        connected: false,
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  async listMarketConfigs(): Promise<MarketTemplateDefinition[]> {
    const cached = this.cache.get<MarketTemplateDefinition[]>('market-configs:all');
    if (cached) return cached;

    try {
      const rows = await this.prisma.marketTemplateConfig.findMany({
        orderBy: [{ displayOrder: 'asc' }, { marketType: 'asc' }],
      });
      if (rows.length > 0) {
        const mapped: MarketTemplateDefinition[] = rows.map((r) => {
          let sportSlugs: string[] = [];
          try {
            const parsed = JSON.parse(r.sportSlugsJson) as unknown;
            if (Array.isArray(parsed)) sportSlugs = parsed.map(String);
          } catch {
            sportSlugs = [];
          }
          return {
            marketType: r.marketType,
            label: r.label,
            category: r.category as MarketTemplateDefinition['category'],
            sportSlugs,
            isEnabled: r.isEnabled,
            allowPreMatch: r.allowPreMatch,
            allowLive: r.allowLive,
            allowBetBuilder: r.allowBetBuilder,
            allowCashOut: r.allowCashOut,
            displayOrder: r.displayOrder,
          };
        });
        this.cache.set('market-configs:all', mapped, 30000);
        return mapped;
      }
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
    }

    return DEFAULT_MARKET_TEMPLATES;
  }

  private async filterMarketsByConfig<
    T extends { type: string; category?: string | null },
  >(markets: T[], eventStatus: string): Promise<Array<T & { category: string }>> {
    const configs = await this.listMarketConfigs();
    const cfgMap = new Map(configs.map((c) => [c.marketType, c]));

    return markets
      .filter((m) => {
        const cfg = cfgMap.get(m.type);
        if (!cfg) return true;
        if (!cfg.isEnabled) return false;
        if (eventStatus === 'LIVE' && !cfg.allowLive) return false;
        if (eventStatus === 'UPCOMING' && !cfg.allowPreMatch) return false;
        return true;
      })
      .map((m) => ({
        ...m,
        category: m.category || cfgMap.get(m.type)?.category || getMarketCategory(m.type),
      }));
  }

  onModuleInit() {
    const isProd =
      process.env.NODE_ENV === 'production' ||
      process.env.APP_ENV === 'PRODUCTION' ||
      process.env.VERCEL === '1';
    if (process.env.NODE_ENV === 'test' || isProd) return;

    if (process.env.LIVE_SIMULATION_ENABLED === 'true') {
      this.liveTimer = setInterval(() => {
        void this.tickLiveEvents();
      }, 15000);
      this.liveTimer.unref();
    }
  }

  onModuleDestroy() {
    if (this.liveTimer) {
      clearInterval(this.liveTimer);
      this.liveTimer = null;
    }
  }

  private async tickLiveEvents() {
    try {
      const setting = await this.prisma.systemSetting.findUnique({
        where: { key: 'LIVE_SIMULATION_ENABLED' },
      });
      if (setting && setting.value !== 'true') return;

      const liveEvents = await this.prisma.event.findMany({
        where: { status: 'LIVE' },
        include: {
          markets: {
            where: { status: 'OPEN', isMain: true },
            include: { selections: { where: { status: 'ACTIVE' } } },
          },
        },
        take: 6,
      });

      for (const evt of liveEvents) {
        const currentMin = evt.matchMinute ?? 1;
        const nextMin = currentMin >= 90 ? 45 : currentMin + 1;
        await this.prisma.event.update({
          where: { id: evt.id },
          data: { matchMinute: nextMin },
        });
        this.realtime.emitMatchScore({
          eventId: evt.id,
          homeScore: evt.homeScore,
          awayScore: evt.awayScore,
          matchMinute: nextMin,
          period: evt.period,
          status: evt.status,
        });

        // Subtle realistic live odds drift on one selection
        const firstMarket = evt.markets[0];
        if (firstMarket && firstMarket.selections.length > 0) {
          const sel = firstMarket.selections[Math.floor(Math.random() * firstMarket.selections.length)];
          const delta = Math.random() > 0.5 ? 2 : -2;
          const nextOdds = Math.max(105, Math.min(1200, sel.oddsScaled + delta));
          if (nextOdds !== sel.oddsScaled) {
            await this.prisma.selection.update({
              where: { id: sel.id },
              data: { oddsScaled: nextOdds, providerRef: 'ICZPLAY_DEMO_FEED' },
            });
            await this.prisma.oddsHistory.create({
              data: {
                selectionId: sel.id,
                previousOddsScaled: sel.oddsScaled,
                newOddsScaled: nextOdds,
                providerRef: 'ICZPLAY_DEMO_FEED',
                reason: 'Live feed tick',
              },
            });
            this.realtime.emitOddsUpdated({
              eventId: evt.id,
              marketId: firstMarket.id,
              selectionId: sel.id,
              previousOddsScaled: sel.oddsScaled,
              newOddsScaled: nextOdds,
              timestamp: new Date().toISOString(),
            });
          }
        }
      }
      this.cache.invalidatePrefix('events:');
    } catch {
      // ignore transient ticker errors
    }
  }

  async countActiveSports() {
    try {
      return await this.prisma.sport.count({ where: { isActive: true } });
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      return INTERNATIONAL_SPORTS_CATALOG.length;
    }
  }

  async countEventsByStatus(status: string) {
    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';
    try {
      return await this.prisma.event.count({
        where: {
          status,
          ...(isProd ? { isSimulated: false } : {}),
        },
      });
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      const snapshot = await this.sportsSync.getLiveProviderSnapshot();
      return snapshot.filter((e) => e.status === status).length;
    }
  }

  async listSports() {
    const cached = this.cache.get('sports:all');
    if (cached) return cached;

    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';

    try {
      const sports = await this.prisma.sport.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        include: {
          _count: {
            select: {
              events: {
                where: {
                  status: { in: ['LIVE', 'UPCOMING'] },
                  ...(isProd ? { isSimulated: false } : {}),
                },
              },
            },
          },
        },
      });
      this.cache.set('sports:all', sports, 10000);
      return sports;
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      this.logger.warn('Database unavailable in listSports; serving live provider sports catalog.');
      const snapshot = await this.sportsSync.getLiveProviderSnapshot();
      const sports = INTERNATIONAL_SPORTS_CATALOG.map((s) => ({
        id: `sport_${s.slug}`,
        slug: s.slug,
        name: s.name,
        icon: s.icon,
        displayOrder: s.displayOrder,
        isActive: true,
        _count: {
          events: snapshot.filter(
            (e) => e.sport.slug === s.slug && (e.status === 'LIVE' || e.status === 'UPCOMING'),
          ).length,
        },
      })).sort((a, b) => a.displayOrder - b.displayOrder);
      this.cache.set('sports:all', sports, 15000);
      return sports;
    }
  }

  async listCompetitions(sportSlug?: string, region?: string, country?: string) {
    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';

    try {
      return await this.prisma.competition.findMany({
        where: {
          isActive: true,
          ...(sportSlug ? { sport: { slug: sportSlug } } : {}),
          ...(region ? { region } : {}),
          ...(country ? { country } : {}),
        },
        include: {
          sport: true,
          _count: {
            select: {
              events: {
                where: {
                  status: { in: ['LIVE', 'UPCOMING'] },
                  ...(isProd ? { isSimulated: false } : {}),
                },
              },
            },
          },
        },
        orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      });
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      this.logger.warn(
        'Database unavailable in listCompetitions; deriving competitions from live provider feed.',
      );
      const snapshot = await this.sportsSync.getLiveProviderSnapshot({ sportSlug });
      const compMap = new Map<
        string,
        {
          id: string;
          slug: string;
          name: string;
          country: string;
          region: string;
          isFeatured: boolean;
          sport: { id: string; slug: string; name: string; icon: string };
          _count: { events: number };
        }
      >();

      for (const evt of snapshot) {
        if (region && evt.competition.region !== region) continue;
        if (country && evt.competition.country.toLowerCase() !== country.toLowerCase()) continue;

        let comp = compMap.get(evt.competition.slug);
        if (!comp) {
          comp = {
            id: evt.competition.id,
            slug: evt.competition.slug,
            name: evt.competition.name,
            country: evt.competition.country,
            region: evt.competition.region,
            isFeatured: evt.competition.isFeatured,
            sport: {
              id: evt.sport.id,
              slug: evt.sport.slug,
              name: evt.sport.name,
              icon: evt.sport.icon,
            },
            _count: { events: 0 },
          };
          compMap.set(evt.competition.slug, comp);
        }
        if (evt.status === 'LIVE' || evt.status === 'UPCOMING') {
          comp._count.events += 1;
        }
      }

      return Array.from(compMap.values()).sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    }
  }

  async listEvents(query: {
    sport?: string;
    competition?: string;
    country?: string;
    region?: string;
    status?: string;
    timeframe?: string;
    date?: string;
    tzOffset?: number;
    featured?: string;
    search?: string;
  }) {
    const cacheKey = `events:${JSON.stringify(query)}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';
    const now = new Date();
    const offsetMs = Number.isFinite(query.tzOffset) ? (query.tzOffset as number) * 60_000 : 0;
    const localNow = new Date(now.getTime() - offsetMs);
    const startOfToday = new Date(
      Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate(), 0, 0, 0, 0) +
        offsetMs,
    );
    const endOfToday = new Date(startOfToday.getTime() + 86400_000 - 1);
    const endOfTomorrow = new Date(endOfToday.getTime() + 86400_000);

    const where: Record<string, unknown> = {};
    if (isProd) where.isSimulated = false;
    if (query.sport) where.sport = { slug: query.sport };

    const compFilter: Record<string, unknown> = {};
    if (query.competition) compFilter.slug = query.competition;
    if (query.country) compFilter.country = query.country;
    if (query.region) compFilter.region = query.region;
    if (Object.keys(compFilter).length > 0) where.competition = compFilter;

    if (query.featured === 'true') where.isFeatured = true;

    if (query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
      const [y, m, d] = query.date.split('-').map(Number);
      const dayStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) + offsetMs);
      const dayEnd = new Date(dayStart.getTime() + 86400_000 - 1);
      where.startTime = { gte: dayStart, lte: dayEnd };
      if (!query.status) {
        where.status = { in: ['LIVE', 'UPCOMING', 'FINISHED', 'POSTPONED', 'CANCELLED'] };
      }
    }

    if (query.status) {
      where.status = query.status;
    } else if (query.timeframe === 'live') {
      where.status = 'LIVE';
    } else if (query.timeframe === 'completed') {
      where.status = 'FINISHED';
    } else if (query.timeframe === 'today') {
      where.status = { in: ['LIVE', 'UPCOMING'] };
      where.startTime = { gte: startOfToday, lte: endOfToday };
    } else if (query.timeframe === 'tomorrow') {
      where.status = 'UPCOMING';
      where.startTime = { gt: endOfToday, lte: endOfTomorrow };
    } else if (query.timeframe === 'starting-soon') {
      const soonEnd = new Date(now.getTime() + 4 * 3600_000);
      where.status = 'UPCOMING';
      where.startTime = { gt: now, lte: soonEnd };
    } else if (query.timeframe === 'upcoming') {
      where.status = 'UPCOMING';
      where.startTime = { gt: now };
    } else if (!query.date) {
      where.status = { in: ['LIVE', 'UPCOMING', 'FINISHED', 'POSTPONED'] };
    }

    if (query.search) {
      const q = query.search.trim();
      where.OR = [
        { homeTeam: { name: { contains: q } } },
        { awayTeam: { name: { contains: q } } },
        { competition: { name: { contains: q } } },
      ];
    }

    try {
      const findQuery = {
        where,
        include: {
          sport: true,
          competition: true,
          homeTeam: true,
          awayTeam: true,
          markets: {
            where: { isMain: true },
            include: { selections: true },
            orderBy: { type: 'asc' as const },
          },
          _count: { select: { markets: true } },
        },
        orderBy: [{ startTime: 'asc' as const }],
        take: 100,
      };

      let events = await this.prisma.event.findMany(findQuery);

      if (events.length === 0 && !query.search && !query.date && query.timeframe !== 'completed') {
        await this.sportsSync.ensureFreshDbSync(query.sport);
        events = await this.prisma.event.findMany(findQuery);
      } else if (query.timeframe === 'live') {
        void this.sportsSync.ensureFreshDbSync(query.sport);
      }

      const rawOrdered = [
        ...events.filter((e) => e.status === 'LIVE'),
        ...events.filter((e) => e.status === 'UPCOMING'),
        ...events.filter((e) => e.status !== 'LIVE' && e.status !== 'UPCOMING'),
      ];
      const ordered = await Promise.all(
        rawOrdered.map(async (evt) => ({
          ...evt,
          markets: await this.filterMarketsByConfig(evt.markets, evt.status),
        })),
      );

      this.cache.set(cacheKey, ordered, 5000);
      return ordered;
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      this.logger.warn('Database unavailable in listEvents; streaming real provider fixtures.');

      const snapshot = await this.sportsSync.getLiveProviderSnapshot({
        sportSlug: query.sport,
        date: query.date,
      });

      let filtered: LiveSnapshotEvent[] = snapshot;
      if (query.sport) {
        filtered = filtered.filter((e) => e.sport.slug === query.sport);
      }
      if (query.competition) {
        filtered = filtered.filter((e) => e.competition.slug === query.competition);
      }
      if (query.country) {
        filtered = filtered.filter(
          (e) => e.competition.country.toLowerCase() === query.country?.toLowerCase(),
        );
      }
      if (query.region) {
        filtered = filtered.filter((e) => e.competition.region === query.region);
      }
      if (query.featured === 'true') {
        filtered = filtered.filter((e) => e.isFeatured);
      }

      if (query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
        const [y, m, d] = query.date.split('-').map(Number);
        const dayStartMs = Date.UTC(y, m - 1, d, 0, 0, 0, 0) + offsetMs;
        const dayEndMs = dayStartMs + 86400_000 - 1;
        filtered = filtered.filter((e) => {
          const t = new Date(e.startTime).getTime();
          return t >= dayStartMs && t <= dayEndMs;
        });
      }

      if (query.status) {
        filtered = filtered.filter((e) => e.status === query.status);
      } else if (query.timeframe === 'live') {
        filtered = filtered.filter((e) => e.status === 'LIVE');
      } else if (query.timeframe === 'completed') {
        filtered = filtered.filter((e) => e.status === 'FINISHED');
      } else if (query.timeframe === 'today') {
        filtered = filtered.filter((e) => {
          const t = new Date(e.startTime).getTime();
          return (
            (e.status === 'LIVE' || e.status === 'UPCOMING') &&
            t >= startOfToday.getTime() &&
            t <= endOfToday.getTime()
          );
        });
      } else if (query.timeframe === 'tomorrow') {
        filtered = filtered.filter((e) => {
          const t = new Date(e.startTime).getTime();
          return (
            e.status === 'UPCOMING' &&
            t > endOfToday.getTime() &&
            t <= endOfTomorrow.getTime()
          );
        });
      } else if (query.timeframe === 'starting-soon') {
        const soonEndMs = now.getTime() + 4 * 3600_000;
        filtered = filtered.filter((e) => {
          const t = new Date(e.startTime).getTime();
          return e.status === 'UPCOMING' && t > now.getTime() && t <= soonEndMs;
        });
      } else if (query.timeframe === 'upcoming') {
        filtered = filtered.filter(
          (e) => e.status === 'UPCOMING' && new Date(e.startTime).getTime() > now.getTime(),
        );
      } else if (!query.date) {
        filtered = filtered.filter(
          (e) =>
            e.status === 'LIVE' ||
            e.status === 'UPCOMING' ||
            e.status === 'FINISHED' ||
            e.status === 'POSTPONED',
        );
      }

      if (query.search) {
        const q = query.search.trim().toLowerCase();
        filtered = filtered.filter(
          (e) =>
            e.homeTeam.name.toLowerCase().includes(q) ||
            e.awayTeam.name.toLowerCase().includes(q) ||
            e.competition.name.toLowerCase().includes(q) ||
            e.sport.name.toLowerCase().includes(q),
        );
      }

      const byTimeAsc = (a: LiveSnapshotEvent, b: LiveSnapshotEvent) =>
        new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      const byTimeDesc = (a: LiveSnapshotEvent, b: LiveSnapshotEvent) =>
        new Date(b.startTime).getTime() - new Date(a.startTime).getTime();

      const liveList = filtered.filter((e) => e.status === 'LIVE').sort(byTimeAsc);
      const upcomingList = filtered.filter((e) => e.status === 'UPCOMING').sort(byTimeAsc);
      const finishedList = filtered
        .filter((e) => e.status !== 'LIVE' && e.status !== 'UPCOMING')
        .sort(query.timeframe === 'completed' ? byTimeDesc : byTimeAsc);

      const sliced = [...liveList, ...upcomingList, ...finishedList].slice(0, 100);
      const ordered = await Promise.all(
        sliced.map(async (evt) => {
          const filteredMarkets = await this.filterMarketsByConfig(evt.markets, evt.status);
          return {
            ...evt,
            markets: filteredMarkets,
            _count: { markets: filteredMarkets.length },
          };
        }),
      );
      this.cache.set(cacheKey, ordered, 15000);
      return ordered;
    }
  }

  async getEventById(id: string) {
    try {
      const event = await this.prisma.event.findUnique({
        where: { id },
        include: {
          sport: true,
          competition: true,
          homeTeam: true,
          awayTeam: true,
          markets: {
            include: { selections: true },
            orderBy: [{ isMain: 'desc' }, { type: 'asc' }],
          },
        },
      });
      if (!event) throw new NotFoundException('Event not found');
      return {
        ...event,
        markets: await this.filterMarketsByConfig(event.markets, event.status),
      };
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      const evt = await this.sportsSync.findLiveSnapshotEventById(id);
      if (!evt) throw new NotFoundException('Event not found');
      const enriched = await this.sportsSync.loadEventExtendedMarketsIfAvailable(evt);
      const filteredMarkets = await this.filterMarketsByConfig(enriched.markets, enriched.status);
      return {
        ...enriched,
        markets: filteredMarkets,
        _count: { markets: filteredMarkets.length },
      };
    }
  }

  async getMarketsForEvent(eventId: string) {
    try {
      const ev = await this.prisma.event.findUnique({
        where: { id: eventId },
        select: { status: true },
      });
      const markets = await this.prisma.market.findMany({
        where: { eventId },
        include: { selections: true },
        orderBy: [{ isMain: 'desc' }, { type: 'asc' }],
      });
      return this.filterMarketsByConfig(markets, ev?.status || 'UPCOMING');
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;
      const evt = await this.sportsSync.findLiveSnapshotEventById(eventId);
      return evt ? this.filterMarketsByConfig(evt.markets, evt.status) : [];
    }
  }

  async getOddsHistory(selectionId: string) {
    return this.prisma.oddsHistory.findMany({
      where: { selectionId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async updateSelectionOdds(selectionId: string, newOddsScaled: number, reason = 'Manual update') {
    const sel = await this.prisma.selection.findUnique({
      where: { id: selectionId },
      include: { market: true },
    });
    if (!sel) throw new NotFoundException('Selection not found');

    const updated = await this.prisma.selection.update({
      where: { id: selectionId },
      data: { oddsScaled: newOddsScaled, providerRef: 'ADMIN_OVERRIDE' },
    });

    await this.prisma.oddsHistory.create({
      data: {
        selectionId,
        previousOddsScaled: sel.oddsScaled,
        newOddsScaled,
        providerRef: 'ADMIN_OVERRIDE',
        reason,
      },
    });

    this.cache.invalidatePrefix('events:');
    this.realtime.emitOddsUpdated({
      eventId: sel.market.eventId,
      marketId: sel.marketId,
      selectionId: sel.id,
      previousOddsScaled: sel.oddsScaled,
      newOddsScaled,
      timestamp: new Date().toISOString(),
    });

    return updated;
  }

  async setMarketStatus(marketId: string, status: string) {
    const market = await this.prisma.market.update({
      where: { id: marketId },
      data: { status },
    });
    this.cache.invalidatePrefix('events:');
    this.realtime.emitMarketStatus({
      eventId: market.eventId,
      marketId: market.id,
      status: market.status,
    });
    return market;
  }
}
