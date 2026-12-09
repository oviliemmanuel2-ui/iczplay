import { Injectable, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../common/cache.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class SportsService implements OnModuleInit, OnModuleDestroy {
  private liveTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly realtime: RealtimeGateway,
  ) {}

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
    return this.prisma.sport.count({ where: { isActive: true } });
  }

  async countEventsByStatus(status: string) {
    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';
    return this.prisma.event.count({
      where: {
        status,
        ...(isProd ? { isSimulated: false } : {}),
      },
    });
  }

  async listSports() {
    const cached = this.cache.get('sports:all');
    if (cached) return cached;

    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';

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
  }

  async listCompetitions(sportSlug?: string, region?: string, country?: string) {
    const isProd =
      process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'PRODUCTION';

    return this.prisma.competition.findMany({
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

    const events = await this.prisma.event.findMany({
      where,
      include: {
        sport: true,
        competition: true,
        homeTeam: true,
        awayTeam: true,
        markets: {
          where: { isMain: true },
          include: { selections: true },
          orderBy: { type: 'asc' },
        },
        _count: { select: { markets: true } },
      },
      orderBy: [{ startTime: 'asc' }],
      take: 100,
    });

    // Place LIVE events first cleanly without changing underlying SQL order for same status
    const ordered = [
      ...events.filter((e) => e.status === 'LIVE'),
      ...events.filter((e) => e.status === 'UPCOMING'),
      ...events.filter((e) => e.status !== 'LIVE' && e.status !== 'UPCOMING'),
    ];

    this.cache.set(cacheKey, ordered, 5000);
    return ordered;
  }

  async getEventById(id: string) {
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
    return event;
  }

  async getMarketsForEvent(eventId: string) {
    return this.prisma.market.findMany({
      where: { eventId },
      include: { selections: true },
      orderBy: [{ isMain: 'desc' }, { type: 'asc' }],
    });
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
