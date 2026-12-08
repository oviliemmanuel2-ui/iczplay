import { Injectable } from '@nestjs/common';
import { calculateCombinedOddsScaled, calculatePotentialPayoutKobo } from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BetslipService {
  constructor(private readonly prisma: PrismaService) {}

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

  async validateSelections(
    items: Array<{ eventId: string; marketId: string; selectionId: string; expectedOddsScaled?: number }>,
    stakeKobo: number,
  ) {
    const selectionIds = items.map((i) => i.selectionId);
    const selections = await this.prisma.selection.findMany({
      where: { id: { in: selectionIds } },
      include: { market: { include: { event: { include: { homeTeam: true, awayTeam: true } } } } },
    });
    const map = new Map(selections.map((s) => [s.id, s]));

    const issues: string[] = [];
    const oddsChanges: Array<{ selectionId: string; previous: number; current: number }> = [];
    const freshOdds: number[] = [];

    for (const item of items) {
      const sel = map.get(item.selectionId);
      if (!sel) {
        issues.push(`Selection ${item.selectionId} no longer exists`);
        continue;
      }
      if (sel.market.event.status !== 'LIVE' && sel.market.event.status !== 'UPCOMING') {
        issues.push(`${sel.market.event.homeTeam.name} vs ${sel.market.event.awayTeam.name} is ${sel.market.event.status}`);
      }
      if (sel.market.status !== 'OPEN') {
        issues.push(`${sel.market.name} is ${sel.market.status}`);
      }
      if (sel.status !== 'ACTIVE') {
        issues.push(`${sel.name} is ${sel.status}`);
      }
      if (item.expectedOddsScaled && item.expectedOddsScaled !== sel.oddsScaled) {
        oddsChanges.push({
          selectionId: sel.id,
          previous: item.expectedOddsScaled,
          current: sel.oddsScaled,
        });
      }
      freshOdds.push(sel.oddsScaled);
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
