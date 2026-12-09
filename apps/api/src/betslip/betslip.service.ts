import { Injectable } from '@nestjs/common';
import { calculateCombinedOddsScaled, calculatePotentialPayoutKobo } from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { isDatabaseUnavailableError } from '../common/prisma-exception.filter';
import { LiveSnapshotEvent, SportsSyncService } from '../sports/sports-sync.service';

@Injectable()
export class BetslipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sportsSync: SportsSyncService,
  ) {}

  async getSlip(userId: string) {
    const slip = await this.prisma.betSlip.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: {
        items: {
          include: {
            event: { include: { homeTeam: true, awayTeam: true, competition: true } },
            market: true,
            selection: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    return {
      id: slip.id,
      stakeKobo: Number(slip.stakeKobo),
      items: slip.items,
    };
  }

  async putSlip(
    userId: string,
    dto: {
      stakeKobo?: number;
      items: Array<{ eventId: string; marketId: string; selectionId: string }>;
    },
  ) {
    const slip = await this.prisma.betSlip.upsert({
      where: { userId },
      update: {
        ...(dto.stakeKobo !== undefined ? { stakeKobo: BigInt(Math.max(0, Math.round(dto.stakeKobo))) } : {}),
      },
      create: {
        userId,
        stakeKobo: BigInt(Math.max(0, Math.round(dto.stakeKobo ?? 0))),
      },
    });

    await this.prisma.betSlipItem.deleteMany({ where: { betSlipId: slip.id } });

    const seenEvents = new Set<string>();
    for (const item of dto.items) {
      if (seenEvents.has(item.eventId)) continue;
      seenEvents.add(item.eventId);
      const sel = await this.prisma.selection.findUnique({ where: { id: item.selectionId } });
      if (!sel) continue;
      await this.prisma.betSlipItem.create({
        data: {
          betSlipId: slip.id,
          eventId: item.eventId,
          marketId: item.marketId,
          selectionId: item.selectionId,
          addedOddsScaled: sel.oddsScaled,
        },
      });
    }

    return this.getSlip(userId);
  }

  async clearSlip(userId: string) {
    const slip = await this.prisma.betSlip.findUnique({ where: { userId } });
    if (slip) {
      await this.prisma.betSlipItem.deleteMany({ where: { betSlipId: slip.id } });
      await this.prisma.betSlip.update({ where: { id: slip.id }, data: { stakeKobo: 0n } });
    }
    return { success: true };
  }

  private evaluateSelectionEntry(params: {
    selectionId: string;
    eventTitle: string;
    eventStatus: string;
    marketName: string;
    marketStatus: string;
    selectionName: string;
    selectionStatus: string;
    oddsScaled: number;
    expectedOddsScaled?: number;
    issues: string[];
    oddsChanges: Array<{ selectionId: string; previous: number; current: number }>;
    freshOdds: number[];
  }) {
    if (params.eventStatus !== 'LIVE' && params.eventStatus !== 'UPCOMING') {
      params.issues.push(`${params.eventTitle} is ${params.eventStatus}`);
    }
    if (params.marketStatus !== 'OPEN') {
      params.issues.push(`${params.marketName} is ${params.marketStatus}`);
    }
    if (params.selectionStatus !== 'ACTIVE') {
      params.issues.push(`${params.selectionName} is ${params.selectionStatus}`);
    }
    if (params.expectedOddsScaled && params.expectedOddsScaled !== params.oddsScaled) {
      params.oddsChanges.push({
        selectionId: params.selectionId,
        previous: params.expectedOddsScaled,
        current: params.oddsScaled,
      });
    }
    params.freshOdds.push(params.oddsScaled);
  }

  async validateSelections(
    items: Array<{ eventId: string; marketId: string; selectionId: string; expectedOddsScaled?: number }>,
    stakeKobo: number,
  ) {
    const issues: string[] = [];
    const oddsChanges: Array<{ selectionId: string; previous: number; current: number }> = [];
    const freshOdds: number[] = [];

    const uniqueEvents = new Set(items.map((i) => i.eventId));
    if (uniqueEvents.size !== items.length) {
      issues.push('Multiple selections from the same match cannot be combined in one accumulator');
    }

    try {
      const selectionIds = items.map((i) => i.selectionId);
      const selections = await this.prisma.selection.findMany({
        where: { id: { in: selectionIds } },
        include: { market: { include: { event: { include: { homeTeam: true, awayTeam: true } } } } },
      });
      const map = new Map(selections.map((s) => [s.id, s]));

      for (const item of items) {
        const sel = map.get(item.selectionId);
        if (!sel) {
          issues.push(`Selection ${item.selectionId} no longer exists`);
          continue;
        }
        this.evaluateSelectionEntry({
          selectionId: sel.id,
          eventTitle: `${sel.market.event.homeTeam.name} vs ${sel.market.event.awayTeam.name}`,
          eventStatus: sel.market.event.status,
          marketName: sel.market.name,
          marketStatus: sel.market.status,
          selectionName: sel.name,
          selectionStatus: sel.status,
          oddsScaled: sel.oddsScaled,
          expectedOddsScaled: item.expectedOddsScaled,
          issues,
          oddsChanges,
          freshOdds,
        });
      }
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;

      const eventCache = new Map<string, LiveSnapshotEvent | null>();
      for (const eventId of uniqueEvents) {
        eventCache.set(eventId, await this.sportsSync.findLiveSnapshotEventById(eventId));
      }

      for (const item of items) {
        const evt = eventCache.get(item.eventId);
        if (!evt) {
          issues.push(`Selection ${item.selectionId} no longer exists`);
          continue;
        }
        const market = evt.markets.find((m) => m.id === item.marketId);
        const sel = market?.selections.find((s) => s.id === item.selectionId);
        if (!market || !sel) {
          issues.push(`Selection ${item.selectionId} no longer exists`);
          continue;
        }
        this.evaluateSelectionEntry({
          selectionId: sel.id,
          eventTitle: `${evt.homeTeam.name} vs ${evt.awayTeam.name}`,
          eventStatus: evt.status,
          marketName: market.name,
          marketStatus: market.status,
          selectionName: sel.name,
          selectionStatus: sel.status,
          oddsScaled: sel.oddsScaled,
          expectedOddsScaled: item.expectedOddsScaled,
          issues,
          oddsChanges,
          freshOdds,
        });
      }
    }

    const combinedOddsScaled = freshOdds.length > 0 ? calculateCombinedOddsScaled(freshOdds) : 100;
    const potentialPayoutKobo =
      freshOdds.length > 0 && stakeKobo > 0
        ? Number(calculatePotentialPayoutKobo(BigInt(Math.round(stakeKobo)), freshOdds))
        : 0;

    return {
      valid: issues.length === 0 && freshOdds.length > 0,
      hasOddsChanges: oddsChanges.length > 0,
      issues,
      oddsChanges,
      combinedOddsScaled,
      potentialPayoutKobo,
    };
  }
}
