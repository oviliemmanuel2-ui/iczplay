import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  calculatePotentialPayoutKobo,
  formatMoney,
  generateCombinations,
  getSystemCombinationSizes,
  SystemBetRule,
} from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../common/cache.service';
import { generateRef } from '../common/crypto.util';
import { evaluateSelectionOutcome } from './settlement-evaluator';

@Injectable()
export class SettlementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
  ) {}

  async settleEvent(
    eventId: string,
    resultInput: {
      status: 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED';
      homeScore: number;
      awayScore: number;
      htHomeScore?: number;
      htAwayScore?: number;
      totalCorners?: number;
      totalCards?: number;
    },
    actorId = 'AUTO_ENGINE',
  ) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        markets: { include: { selections: true } },
        homeTeam: true,
        awayTeam: true,
      },
    });
    if (!event) throw new NotFoundException('Event not found');

    // Update event official result and close markets
    await this.prisma.$transaction(async (tx) => {
      await tx.event.update({
        where: { id: eventId },
        data: {
          status: resultInput.status,
          homeScore: resultInput.homeScore,
          awayScore: resultInput.awayScore,
          htHomeScore: resultInput.htHomeScore ?? event.htHomeScore ?? 0,
          htAwayScore: resultInput.htAwayScore ?? event.htAwayScore ?? 0,
          totalCorners: resultInput.totalCorners ?? event.totalCorners ?? 10,
          totalCards: resultInput.totalCards ?? event.totalCards ?? 4,
          settledAt: new Date(),
        },
      });

      for (const market of event.markets) {
        await tx.market.update({
          where: { id: market.id },
          data: { status: 'SETTLED' },
        });
        for (const sel of market.selections) {
          const outcome = evaluateSelectionOutcome(market.type, market.line, sel.code, resultInput);
          await tx.selection.update({
            where: { id: sel.id },
            data: { status: outcome },
          });
        }
      }
    });

    this.cache.invalidatePrefix('events:');
    this.realtime.emitMatchScore({
      eventId,
      homeScore: resultInput.homeScore,
      awayScore: resultInput.awayScore,
      status: resultInput.status,
    });

    // Update all PENDING bet selections referencing this event
    const affectedBetSelections = await this.prisma.betSelection.findMany({
      where: { eventId, status: 'PENDING' },
      include: { market: true },
    });

    const affectedBetIds = new Set<string>();
    for (const bs of affectedBetSelections) {
      const outcome = evaluateSelectionOutcome(
        bs.market.type,
        bs.market.line,
        bs.selectionCode,
        resultInput,
      );
      await this.prisma.betSelection.update({
        where: { id: bs.id },
        data: { status: outcome },
      });
      affectedBetIds.add(bs.betId);
    }

    // Attempt settlement for each affected bet
    const settledBets: Array<{ betId: string; reference: string; outcome: string; payoutKobo: number }> = [];
    for (const betId of affectedBetIds) {
      const res = await this.trySettleBet(betId, actorId);
      if (res) settledBets.push(res);
    }

    return {
      eventId,
      status: resultInput.status,
      settledBetsCount: settledBets.length,
      settledBets,
    };
  }

  private async trySettleBet(betId: string, actorId: string) {
    const bet = await this.prisma.bet.findUnique({
      where: { id: betId },
      include: { selections: true, settlement: true },
    });
    if (!bet || bet.settlement) return null; // Duplicate settlement prevention
    if (bet.status !== 'PENDING' && bet.status !== 'PROCESSING') return null;

    const anyLost = bet.selections.some((s) => s.status === 'LOST');
    const anyPending = bet.selections.some((s) => s.status === 'PENDING');

    let finalOutcome: 'WON' | 'LOST' | 'VOID';
    let payoutKobo = 0n;

    if (bet.betType === 'SYSTEM') {
      if (anyPending) {
        return null; // Wait for every selection in system bet to settle
      }
      let sysCfg: { systemRule?: SystemBetRule; stakePerComboKobo?: number; combinationCount?: number } = {};
      if (bet.systemConfigJson) {
        try {
          sysCfg = JSON.parse(bet.systemConfigJson) as typeof sysCfg;
        } catch {
          sysCfg = {};
        }
      }
      const rule = sysCfg.systemRule || 'DOUBLES';
      const sizes = getSystemCombinationSizes(rule, bet.selections.length);
      const comboCount = sizes.reduce(
        (acc, sz) => acc + generateCombinations(bet.selections, sz).length,
        0,
      );
      const stakePerCombo =
        sysCfg.stakePerComboKobo !== undefined
          ? BigInt(sysCfg.stakePerComboKobo)
          : comboCount > 0
            ? bet.stakeKobo / BigInt(comboCount)
            : bet.stakeKobo;

      let totalVoidOnly = 0n;
      let totalWonCombos = 0;

      for (const size of sizes) {
        const combos = generateCombinations(bet.selections, size);
        for (const combo of combos) {
          if (combo.some((leg) => leg.status === 'LOST')) {
            continue;
          }
          const wonLegs = combo.filter((leg) => leg.status === 'WON');
          if (wonLegs.length === 0) {
            payoutKobo += stakePerCombo;
            totalVoidOnly += stakePerCombo;
          } else {
            totalWonCombos += 1;
            payoutKobo += calculatePotentialPayoutKobo(
              stakePerCombo,
              wonLegs.map((w) => w.oddsScaled),
            );
          }
        }
      }

      if (payoutKobo === 0n) {
        finalOutcome = 'LOST';
      } else if (totalWonCombos === 0 && totalVoidOnly === bet.stakeKobo) {
        finalOutcome = 'VOID';
      } else {
        finalOutcome = 'WON';
      }
    } else {
      if (!anyLost && anyPending) {
        return null; // Waiting for remaining accumulator legs
      }

      if (anyLost) {
        finalOutcome = 'LOST';
        payoutKobo = 0n;
      } else {
        const wonLegs = bet.selections.filter((s) => s.status === 'WON');
        if (wonLegs.length === 0) {
          finalOutcome = 'VOID';
          payoutKobo = bet.stakeKobo;
        } else {
          finalOutcome = 'WON';
          payoutKobo = calculatePotentialPayoutKobo(
            bet.stakeKobo,
            wonLegs.map((s) => s.oddsScaled),
          );
        }
      }
    }

    const settlementRef = generateRef('SET');

    const result = await this.prisma.$transaction(async (tx) => {
      // Atomic claim to prevent concurrent duplicate settlement
      const claimed = await tx.bet.updateMany({
        where: { id: betId, status: 'PENDING' },
        data: { status: 'PROCESSING' },
      });
      if (claimed.count === 0) return null;

      let ledgerTxId: string;
      let updatedWallet;

      if (finalOutcome === 'WON') {
        const res = await this.walletService.settleBetWin(tx, {
          userId: bet.userId,
          stakeKobo: bet.stakeKobo,
          payoutKobo,
          betReference: bet.reference,
        });
        ledgerTxId = res.ledgerTx.id;
        updatedWallet = res.wallet;
      } else if (finalOutcome === 'LOST') {
        const res = await this.walletService.settleBetLoss(tx, {
          userId: bet.userId,
          stakeKobo: bet.stakeKobo,
          betReference: bet.reference,
        });
        ledgerTxId = res.ledgerTx.id;
        updatedWallet = res.wallet;
      } else {
        const res = await this.walletService.settleBetVoid(tx, {
          userId: bet.userId,
          stakeKobo: bet.stakeKobo,
          betReference: bet.reference,
        });
        ledgerTxId = res.ledgerTx.id;
        updatedWallet = res.wallet;
      }

      const settlement = await tx.settlement.create({
        data: {
          betId: bet.id,
          reference: settlementRef,
          outcome: finalOutcome,
          payoutKobo,
          ledgerTxId,
          settledBy: actorId,
        },
      });

      await tx.bet.update({
        where: { id: bet.id },
        data: {
          status: finalOutcome,
          payoutKobo,
          settledAt: new Date(),
        },
      });

      await tx.betStatusHistory.create({
        data: {
          betId: bet.id,
          fromStatus: 'PENDING',
          toStatus: finalOutcome,
          reason: `Settled (${settlementRef})`,
          actorId,
        },
      });

      return { settlement, wallet: updatedWallet };
    });

    if (!result) return null;

    this.walletService.emitWalletUpdate(bet.userId, result.wallet);
    this.realtime.emitBetSettled(bet.userId, {
      betId: bet.id,
      reference: bet.reference,
      outcome: finalOutcome,
      payoutKobo: Number(payoutKobo),
    });

    await this.notifications.create({
      userId: bet.userId,
      category: 'SETTLEMENT',
      title: `Bet ${finalOutcome}: ${bet.reference}`,
      message:
        finalOutcome === 'WON'
          ? `Congratulations! Your bet ${bet.reference} won ${formatMoney(payoutKobo, result.wallet.currency)}.`
          : finalOutcome === 'VOID'
            ? `Your bet ${bet.reference} was voided and ${formatMoney(payoutKobo, result.wallet.currency)} was refunded.`
            : `Your bet ${bet.reference} has been settled as lost.`,
    });

    return {
      betId: bet.id,
      reference: bet.reference,
      outcome: finalOutcome,
      payoutKobo: Number(payoutKobo),
    };
  }

  async adjustSettlement(
    betId: string,
    newOutcome: 'WON' | 'LOST' | 'VOID',
    reason: string,
    adminUserId: string,
    adminEmail: string,
    ipAddress?: string,
  ) {
    const bet = await this.prisma.bet.findUnique({
      where: { id: betId },
      include: { settlement: true },
    });
    if (!bet || !bet.settlement) {
      throw new BadRequestException('Bet must be settled before a settlement adjustment can be applied');
    }

    const previousOutcome = bet.settlement.outcome;
    const previousPayout = bet.settlement.payoutKobo;
    const newPayout =
      newOutcome === 'WON'
        ? bet.potentialPayoutKobo
        : newOutcome === 'VOID'
          ? bet.stakeKobo
          : 0n;

    if (previousOutcome === newOutcome && previousPayout === newPayout) {
      throw new BadRequestException('New outcome matches current settlement');
    }

    const adjustmentId = generateRef('ADJ');

    const { adjustment, wallet } = await this.prisma.$transaction(async (tx) => {
      const { ledgerTxId, wallet: updatedWallet } = await this.walletService.adjustSettledBet(tx, {
        userId: bet.userId,
        stakeKobo: bet.stakeKobo,
        previousPayoutKobo: previousPayout,
        newPayoutKobo: newPayout,
        betReference: bet.reference,
        adjustmentId,
      });

      const adj = await tx.settlementAdjustment.create({
        data: {
          settlementId: bet.settlement!.id,
          previousOutcome,
          newOutcome,
          previousPayout,
          newPayout,
          reason,
          adminUserId,
          ledgerTxId,
        },
      });

      await tx.settlement.update({
        where: { id: bet.settlement!.id },
        data: { outcome: newOutcome, payoutKobo: newPayout },
      });

      await tx.bet.update({
        where: { id: bet.id },
        data: { status: newOutcome, payoutKobo: newPayout },
      });

      await tx.betStatusHistory.create({
        data: {
          betId: bet.id,
          fromStatus: previousOutcome,
          toStatus: newOutcome,
          reason: `Admin override: ${reason}`,
          actorId: adminUserId,
        },
      });

      return { adjustment: adj, wallet: updatedWallet };
    });

    await this.audit.log({
      actorType: 'ADMIN',
      actorId: adminUserId,
      actorEmail: adminEmail,
      action: 'SETTLEMENT_ADJUSTED',
      entityType: 'Bet',
      entityId: bet.id,
      details: {
        betReference: bet.reference,
        previousOutcome,
        newOutcome,
        previousPayout: Number(previousPayout),
        newPayout: Number(newPayout),
        reason,
      },
      ipAddress,
    });

    this.walletService.emitWalletUpdate(bet.userId, wallet);
    await this.notifications.create({
      userId: bet.userId,
      category: 'SETTLEMENT',
      title: `Bet Settlement Adjusted (${bet.reference})`,
      message: `Your bet ${bet.reference} was reviewed and updated from ${previousOutcome} to ${newOutcome}.`,
    });

    return {
      ...adjustment,
      previousPayout: Number(adjustment.previousPayout),
      newPayout: Number(adjustment.newPayout),
      wallet,
    };
  }
}
