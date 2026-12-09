import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../common/cache.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ApiSportsAdapter, TheOddsApiAdapter } from './sports-providers';
import {
  ISportsDataProvider,
  NormalizedEvent,
  ProviderHealthStatus,
} from './sports-provider.interface';

function makeShortName(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9 ]/g, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`.toUpperCase();
  }
  return cleaned.slice(0, 3).toUpperCase() || 'TM';
}

@Injectable()
export class SportsSyncService {
  private readonly logger = new Logger(SportsSyncService.name);
  private readonly providers: ISportsDataProvider[] = [
    new TheOddsApiAdapter(),
    new ApiSportsAdapter(),
  ];

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly realtime: RealtimeGateway,
  ) {}

  getRegisteredProviders(): ISportsDataProvider[] {
    return this.providers;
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
      update: {},
      create: {
        name: evt.homeTeamName,
        shortName: makeShortName(evt.homeTeamName),
        country: evt.competition.country,
      },
    });

    const awayTeam = await this.prisma.team.upsert({
      where: { name: evt.awayTeamName },
      update: {},
      create: {
        name: evt.awayTeamName,
        shortName: makeShortName(evt.awayTeamName),
        country: evt.competition.country,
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

    let oddsUpdated = 0;

    for (const m of evt.markets) {
      let existingMarket = await this.prisma.market.findFirst({
        where: {
          eventId: dbEvent.id,
          type: m.type,
          line: m.line ?? null,
        },
        include: { selections: true },
      });

      if (!existingMarket) {
        existingMarket = await this.prisma.market.create({
          data: {
            eventId: dbEvent.id,
            type: m.type,
            name: m.name,
            line: m.line ?? null,
            status: m.status || 'OPEN',
            isMain: m.isMain,
            selections: {
              create: m.selections.map((s) => ({
                code: s.code,
                name: s.name,
                oddsScaled: s.oddsScaled,
                status: s.status || 'ACTIVE',
                providerRef: evt.providerCode,
              })),
            },
          },
          include: { selections: true },
        });
        oddsUpdated += existingMarket.selections.length;
      } else {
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
              },
            });
            oddsUpdated += 1;
          } else if (existingSel.oddsScaled !== s.oddsScaled) {
            await this.prisma.selection.update({
              where: { id: existingSel.id },
              data: { oddsScaled: s.oddsScaled, providerRef: evt.providerCode },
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
              timestamp: new Date().toISOString(),
            });
            oddsUpdated += 1;
          }
        }
      }
    }

    this.logger.debug(`Synced ${evt.homeTeamName} vs ${evt.awayTeamName} (${oddsUpdated} odds updates)`);
    return { upserted: true, oddsUpdated };
  }
}
