import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  calculateCashOutOfferMinor,
  calculateCombinedOddsScaled,
  calculatePartialCashOutMinor,
  calculatePotentialPayoutKobo,
  calculateSystemBetSummary,
  formatMoney,
  getSystemCombinationSizes,
  SystemBetRule,
  validateSameGameCompatibility,
} from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { ResponsibleGamblingService } from '../responsible-gambling/rg.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RiskService } from '../risk/risk.service';
import { InternationalService } from '../international/international.service';
import { SportsService } from '../sports/sports.service';
import { generateRef } from '../common/crypto.util';

@Injectable()
export class BettingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly rg: ResponsibleGamblingService,
    private readonly notifications: NotificationsService,
    private readonly risk: RiskService,
    private readonly international: InternationalService,
    private readonly sportsService: SportsService,
  ) {}

  private serializeBet(bet: {
    id: string;
    reference: string;
    idempotencyKey: string;
    userId: string;
    betType: string;
    status: string;
    stakeKobo: bigint;
    combinedOddsScaled: number;
    potentialPayoutKobo: bigint;
    payoutKobo: bigint;
    cashOutKobo?: bigint | null;
    cashedOutAt?: Date | null;
    systemConfigJson?: string | null;
    isDemo: boolean;
    settledAt: Date | null;
    createdAt: Date;
    selections?: unknown[];
    statusHistory?: unknown[];
    settlement?: {
      id: string;
      reference: string;
      outcome: string;
      payoutKobo: bigint;
      settledBy: string;
      createdAt: Date;
    } | null;
  }) {
    return {
      ...bet,
      stakeKobo: Number(bet.stakeKobo),
      potentialPayoutKobo: Number(bet.potentialPayoutKobo),
      payoutKobo: Number(bet.payoutKobo),
      cashOutKobo: bet.cashOutKobo !== null && bet.cashOutKobo !== undefined ? Number(bet.cashOutKobo) : null,
      partialCashOutKobo: Number((bet as { partialCashOutKobo?: bigint }).partialCashOutKobo ?? 0n),
      settlement: bet.settlement
        ? {
            ...bet.settlement,
            payoutKobo: Number(bet.settlement.payoutKobo),
          }
        : undefined,
    };
  }

  async placeBet(
    userId: string,
    dto: {
      idempotencyKey: string;
      stakeKobo: number;
      betType?: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR' | 'SYSTEM' | 'BET_BUILDER' | 'SAME_GAME_MULTI';
      systemRule?: SystemBetRule;
      stakePerComboKobo?: number;
      acceptOddsChanges?: boolean;
      selections: Array<{
        eventId: string;
        marketId: string;
        selectionId: string;
        expectedOddsScaled?: number;
      }>;
    },
    ipAddress?: string,
  ) {
    // 1. Idempotency check
    const existingBet = await this.prisma.bet.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: { selections: true, statusHistory: true },
    });
    if (existingBet) {
      if (existingBet.userId !== userId) {
        throw new ForbiddenException('Idempotency key belongs to another customer');
      }
      return {
        idempotentReplay: true,
        bet: this.serializeBet(existingBet),
      };
    }

    if (!dto.selections || dto.selections.length === 0) {
      throw new BadRequestException('At least one selection is required');
    }

    // 2. Customer eligibility, jurisdiction & age verification
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, wallet: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const jurisdiction = await this.international.assertJurisdictionAllowed(
      user.profile?.country || 'GB',
    );
    const minAge = jurisdiction.minAge || 18;
    const ageMs = Date.now() - user.dateOfBirth.getTime();
    if (ageMs < minAge * 365.25 * 24 * 3600 * 1000) {
      throw new ForbiddenException(`Customer does not meet ${minAge}+ age requirement`);
    }

    const currency = user.wallet?.currency || user.profile?.currency || 'USD';
    let stakeKobo = BigInt(Math.round(dto.stakeKobo));

    // 3. Currency / System limits
    const [settings, curLimits, marketConfigs] = await Promise.all([
      this.prisma.systemSetting.findMany({
        where: { key: { in: ['MIN_STAKE_KOBO', 'MAX_STAKE_KOBO', 'MAX_PAYOUT_KOBO'] } },
      }),
      this.international.getCurrencyLimits(currency),
      this.sportsService.listMarketConfigs(),
    ]);
    const setMap = new Map(settings.map((s) => [s.key, s.value]));
    const cfgMap = new Map(marketConfigs.map((c) => [c.marketType, c]));
    const minStake = setMap.has('MIN_STAKE_KOBO')
      ? BigInt(setMap.get('MIN_STAKE_KOBO')!)
      : curLimits.minStakeMinor;
    const maxStake = setMap.has('MAX_STAKE_KOBO')
      ? BigInt(setMap.get('MAX_STAKE_KOBO')!)
      : curLimits.maxStakeMinor;
    const maxPayout = setMap.has('MAX_PAYOUT_KOBO')
      ? BigInt(setMap.get('MAX_PAYOUT_KOBO')!)
      : curLimits.maxPayoutMinor;

    // 5. Structure validation per betType (SINGLE | MULTIPLE | ACCUMULATOR | SYSTEM | BET_BUILDER)
    const eventIds = dto.selections.map((s) => s.eventId);
    const marketIds = dto.selections.map((s) => s.marketId);
    const requestedType =
      dto.betType === 'SAME_GAME_MULTI' ? 'BET_BUILDER' : dto.betType;

    if (requestedType === 'BET_BUILDER') {
      if (dto.selections.length < 2) {
        throw new BadRequestException('Bet Builder requires at least 2 selections from the same match');
      }
      if (new Set(eventIds).size !== 1) {
        throw new BadRequestException('Bet Builder selections must belong to the same match');
      }
      if (new Set(marketIds).size !== marketIds.length) {
        throw new BadRequestException('Bet Builder cannot combine multiple selections from the same market');
      }
    } else {
      if (new Set(eventIds).size !== eventIds.length) {
        throw new BadRequestException('Multiple selections from the same match cannot be combined outside Bet Builder');
      }
      if (requestedType === 'SYSTEM') {
        if (!dto.systemRule) {
          throw new BadRequestException('systemRule is required for System bets');
        }
        if (getSystemCombinationSizes(dto.systemRule, dto.selections.length).length === 0) {
          throw new BadRequestException(
            `Invalid selection count (${dto.selections.length}) for ${dto.systemRule} system bet`,
          );
        }
      }
    }

    // 6. Validate events, markets, selections, and current odds
    const selectionRecords = await this.prisma.selection.findMany({
      where: { id: { in: dto.selections.map((s) => s.selectionId) } },
      include: {
        market: {
          include: {
            event: {
              include: { homeTeam: true, awayTeam: true },
            },
          },
        },
      },
    });
    const selMap = new Map(selectionRecords.map((s) => [s.id, s]));

    const oddsChanges: Array<{ selectionId: string; expected: number; current: number }> = [];
    const acceptedSelections: Array<{
      eventId: string;
      marketId: string;
      selectionId: string;
      eventName: string;
      marketName: string;
      selectionName: string;
      selectionCode: string;
      oddsScaled: number;
    }> = [];

    for (const item of dto.selections) {
      const sel = selMap.get(item.selectionId);
      if (!sel || sel.marketId !== item.marketId || sel.market.eventId !== item.eventId) {
        throw new BadRequestException('Invalid selection or market reference');
      }
      const evt = sel.market.event;
      if (evt.status !== 'LIVE' && evt.status !== 'UPCOMING') {
        throw new BadRequestException(`Betting closed: ${evt.homeTeam.name} vs ${evt.awayTeam.name} is ${evt.status}`);
      }
      if (sel.market.status !== 'OPEN') {
        throw new BadRequestException(`Market suspended or closed: ${sel.market.name}`);
      }
      if (sel.status !== 'ACTIVE') {
        throw new BadRequestException(`Selection unavailable: ${sel.name}`);
      }
      if (evt.status === 'LIVE' && sel.market.lastOddsUpdatedAt) {
        const updatedMs = new Date(sel.market.lastOddsUpdatedAt).getTime();
        const maxAgeMs = Number(process.env.LIVE_STALE_ODDS_MAX_AGE_MS || 180000);
        if (Number.isFinite(updatedMs) && Date.now() - updatedMs > maxAgeMs) {
          throw new BadRequestException(
            `Live odds for ${sel.market.name} are stale — refresh before placing bet`,
          );
        }
      }
      const mCfg = cfgMap.get(sel.market.type);
      if (mCfg) {
        if (!mCfg.isEnabled) {
          throw new BadRequestException(`Market category disabled by admin: ${sel.market.name}`);
        }
        if (evt.status === 'LIVE' && !mCfg.allowLive) {
          throw new BadRequestException(`Live betting is disabled for ${sel.market.name}`);
        }
        if (evt.status === 'UPCOMING' && !mCfg.allowPreMatch) {
          throw new BadRequestException(`Pre-match betting is disabled for ${sel.market.name}`);
        }
        if (requestedType === 'BET_BUILDER' && !mCfg.allowBetBuilder) {
          throw new BadRequestException(`${sel.market.name} is not eligible for Bet Builder`);
        }
      }
      if (
        item.expectedOddsScaled !== undefined &&
        item.expectedOddsScaled !== sel.oddsScaled &&
        !dto.acceptOddsChanges
      ) {
        oddsChanges.push({
          selectionId: sel.id,
          expected: item.expectedOddsScaled,
          current: sel.oddsScaled,
        });
      }

      acceptedSelections.push({
        eventId: evt.id,
        marketId: sel.market.id,
        selectionId: sel.id,
        eventName: `${evt.homeTeam.name} vs ${evt.awayTeam.name}`,
        marketName: sel.market.name,
        selectionName: sel.name,
        selectionCode: sel.code,
        oddsScaled: sel.oddsScaled,
      });
    }

    if (requestedType === 'BET_BUILDER') {
      const compat = validateSameGameCompatibility(
        selectionRecords.map((r) => ({
          eventId: r.market.eventId,
          marketId: r.marketId,
          marketType: r.market.type,
          selectionCode: r.code,
        })),
      );
      if (!compat.valid) {
        throw new BadRequestException(compat.reason || 'Incompatible selections in Bet Builder');
      }
    }

    if (oddsChanges.length > 0) {
      throw new ConflictException({
        code: 'ODDS_CHANGED',
        message: 'Odds have changed since you added selections to your slip',
        oddsChanges,
      });
    }

    const oddsList = acceptedSelections.map((s) => s.oddsScaled);
    let combinedOddsScaled = calculateCombinedOddsScaled(oddsList);
    let potentialPayoutKobo = 0n;
    let systemConfigJson: string | null = null;

    if (requestedType === 'SYSTEM' && dto.systemRule) {
      const perCombo = BigInt(Math.round(dto.stakePerComboKobo ?? dto.stakeKobo));
      const summary = calculateSystemBetSummary(oddsList, perCombo, dto.systemRule);
      if (summary.combinationCount === 0) {
        throw new BadRequestException(`Invalid selection count for ${dto.systemRule} system bet`);
      }
      stakeKobo = summary.totalStakeMinor;
      potentialPayoutKobo = summary.maxPotentialPayoutMinor;
      combinedOddsScaled =
        stakeKobo > 0n ? Math.max(100, Number((potentialPayoutKobo * 100n) / stakeKobo)) : 100;
      systemConfigJson = JSON.stringify({
        systemRule: dto.systemRule,
        combinationCount: summary.combinationCount,
        stakePerComboKobo: Number(perCombo),
      });
    } else {
      potentialPayoutKobo = calculatePotentialPayoutKobo(stakeKobo, oddsList);
    }

    if (stakeKobo < minStake) {
      throw new BadRequestException(`Minimum stake is ${formatMoney(minStake, currency)}`);
    }
    if (stakeKobo > maxStake) {
      throw new BadRequestException(`Maximum stake is ${formatMoney(maxStake, currency)}`);
    }

    // 4. Responsible gambling limits & self-exclusion check
    await this.rg.assertCanBet(userId, stakeKobo);

    if (potentialPayoutKobo > maxPayout) {
      throw new BadRequestException(
        `Potential payout ${formatMoney(potentialPayoutKobo, currency)} exceeds maximum authorized payout of ${formatMoney(maxPayout, currency)}`,
      );
    }

    const betType =
      requestedType === 'SYSTEM'
        ? 'SYSTEM'
        : requestedType === 'BET_BUILDER'
          ? 'BET_BUILDER'
          : acceptedSelections.length === 1
            ? 'SINGLE'
            : dto.betType === 'MULTIPLE'
              ? 'MULTIPLE'
              : 'ACCUMULATOR';

    const reference = generateRef('BET');

    // 7. Atomic bet creation + wallet reservation via WalletService (never direct balance mutation)
    const { bet, wallet } = await this.prisma.$transaction(async (tx) => {
      const { wallet: updatedWallet } = await this.walletService.reserveBetStake(tx, {
        userId,
        stakeKobo,
        betReference: reference,
      });

      const createdBet = await tx.bet.create({
        data: {
          reference,
          idempotencyKey: dto.idempotencyKey,
          userId,
          betType,
          status: 'PENDING',
          stakeKobo,
          combinedOddsScaled,
          potentialPayoutKobo,
          systemConfigJson,
          isDemo: true,
          placedIp: ipAddress,
          selections: {
            create: acceptedSelections,
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: 'PENDING',
              reason: 'Bet accepted by ICZPLAY Betting Engine',
              actorId: userId,
            },
          },
        },
        include: { selections: true, statusHistory: true },
      });

      return { bet: createdBet, wallet: updatedWallet };
    });

    this.walletService.emitWalletUpdate(userId, wallet);
    await this.risk.evaluateBet(userId, stakeKobo, potentialPayoutKobo);
    await this.notifications.create({
      userId,
      category: 'BET',
      title: 'Bet Accepted',
      message: `Your ${betType.toLowerCase()} bet ${bet.reference} (${formatMoney(stakeKobo, currency)}) is active.`,
    });

    return {
      idempotentReplay: false,
      bet: this.serializeBet(bet),
      wallet,
    };
  }

  async listUserBets(userId: string, status?: string, limit = 50) {
    const bets = await this.prisma.bet.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      include: {
        selections: {
          include: {
            event: { select: { status: true, homeScore: true, awayScore: true, startTime: true } },
          },
        },
        settlement: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return bets.map((b) => this.serializeBet(b));
  }

  async getUserBet(userId: string, id: string) {
    const bet = await this.prisma.bet.findFirst({
      where: { id, userId },
      include: {
        selections: {
          include: {
            event: { include: { homeTeam: true, awayTeam: true, competition: true } },
          },
        },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        settlement: { include: { adjustments: true } },
      },
    });
    if (!bet) throw new NotFoundException('Bet not found');
    return {
      ...this.serializeBet(bet),
      settlement: bet.settlement
        ? {
            ...bet.settlement,
            payoutKobo: Number(bet.settlement.payoutKobo),
            adjustments: bet.settlement.adjustments.map((a) => ({
              ...a,
              previousPayout: Number(a.previousPayout),
              newPayout: Number(a.newPayout),
            })),
          }
        : null,
    };
  }

  async getCashOutQuote(userId: string, betId: string) {
    const [bet, marketConfigs] = await Promise.all([
      this.prisma.bet.findFirst({
        where: { id: betId, userId },
        include: {
          selections: {
            include: {
              event: true,
              market: true,
              selection: true,
            },
          },
        },
      }),
      this.sportsService.listMarketConfigs(),
    ]);
    if (!bet) throw new NotFoundException('Bet not found');

    if (bet.status !== 'PENDING') {
      return {
        betId: bet.id,
        eligible: false,
        reason: `Bet is already ${bet.status}`,
        cashOutOfferKobo: 0,
      };
    }

    if (bet.betType === 'SYSTEM') {
      return {
        betId: bet.id,
        eligible: false,
        reason: 'Cash-out is not available for multi-combination system bets',
        cashOutOfferKobo: 0,
      };
    }

    const cfgMap = new Map(marketConfigs.map((c) => [c.marketType, c]));
    const liveOdds: number[] = [];

    for (const leg of bet.selections) {
      if (leg.status === 'LOST' || leg.status === 'VOID') {
        return {
          betId: bet.id,
          eligible: false,
          reason: 'One or more legs are already settled',
          cashOutOfferKobo: 0,
        };
      }
      if (leg.event.status !== 'LIVE' && leg.event.status !== 'UPCOMING') {
        return {
          betId: bet.id,
          eligible: false,
          reason: `Cash-out suspended: ${leg.eventName} is ${leg.event.status}`,
          cashOutOfferKobo: 0,
        };
      }
      if (leg.market.status !== 'OPEN' || leg.selection.status !== 'ACTIVE') {
        return {
          betId: bet.id,
          eligible: false,
          reason: `Cash-out unavailable: ${leg.marketName} is suspended or closed`,
          cashOutOfferKobo: 0,
        };
      }
      const cfg = cfgMap.get(leg.market.type);
      if (cfg && !cfg.allowCashOut) {
        return {
          betId: bet.id,
          eligible: false,
          reason: `Cash-out is disabled for ${leg.market.name}`,
          cashOutOfferKobo: 0,
        };
      }
      if (leg.status === 'WON') {
        liveOdds.push(100);
      } else {
        liveOdds.push(leg.selection.oddsScaled);
      }
    }

    const currentLiveCombinedOddsScaled = calculateCombinedOddsScaled(liveOdds);
    const offerKobo = calculateCashOutOfferMinor({
      stakeMinor: bet.stakeKobo,
      lockedCombinedOddsScaled: bet.combinedOddsScaled,
      currentLiveCombinedOddsScaled,
      marginBps: 500,
      maxPayoutMinor: bet.potentialPayoutKobo,
    });

    return {
      betId: bet.id,
      eligible: offerKobo > 0n,
      reason: offerKobo > 0n ? null : 'Cash-out offer unavailable',
      cashOutOfferKobo: Number(offerKobo),
      remainingStakeKobo: Number(bet.stakeKobo),
      currentLiveCombinedOddsScaled,
      partialOptions: [25, 50, 75, 100],
    };
  }

  async cashOutBet(userId: string, betId: string, partialPercent = 100) {
    const pct = Math.min(100, Math.max(10, Math.round(partialPercent || 100)));
    const quote = await this.getCashOutQuote(userId, betId);
    if (!quote.eligible || quote.cashOutOfferKobo <= 0) {
      throw new BadRequestException(quote.reason || 'Cash-out is not currently available');
    }

    const fullOfferKobo = BigInt(quote.cashOutOfferKobo);
    const liveOddsScaled = quote.currentLiveCombinedOddsScaled ?? 100;
    const settlementRef = generateRef('CSH');

    const { bet, wallet, cashOutAmountKobo, isPartial } = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.bet.updateMany({
        where: { id: betId, userId, status: 'PENDING' },
        data: { status: 'PROCESSING' },
      });
      if (claimed.count === 0) {
        throw new BadRequestException('Bet has already been settled or cashed out');
      }

      const existingBet = await tx.bet.findUniqueOrThrow({ where: { id: betId } });
      const partialMath = calculatePartialCashOutMinor({
        fullCashOutOfferMinor: fullOfferKobo,
        stakeMinor: existingBet.stakeKobo,
        potentialPayoutMinor: existingBet.potentialPayoutKobo,
        partialPercent: pct,
      });

      const isPartialCashOut = pct < 100 && partialMath.remainingStakeMinor > 0n;
      const settledStake = isPartialCashOut ? partialMath.settledStakeMinor : existingBet.stakeKobo;
      const cashOutAmount = isPartialCashOut ? partialMath.cashOutMinor : fullOfferKobo;

      if (cashOutAmount <= 0n || settledStake <= 0n) {
        throw new BadRequestException('Partial cash-out amount is too small');
      }

      const { ledgerTx, wallet: updatedWallet } = await this.walletService.settleBetCashOut(tx, {
        userId,
        stakeKobo: settledStake,
        cashOutKobo: cashOutAmount,
        betReference: existingBet.reference,
        cashOutReference: settlementRef,
      });

      await tx.cashOutTransaction.create({
        data: {
          reference: settlementRef,
          betId: existingBet.id,
          userId,
          type: isPartialCashOut ? 'PARTIAL' : 'FULL',
          partialPercent: pct,
          settledStakeKobo: settledStake,
          cashOutAmountKobo: cashOutAmount,
          liveOddsScaled,
          ledgerTxId: ledgerTx.id,
        },
      });

      if (isPartialCashOut) {
        const updatedBet = await tx.bet.update({
          where: { id: existingBet.id },
          data: {
            status: 'PENDING',
            stakeKobo: partialMath.remainingStakeMinor,
            potentialPayoutKobo: partialMath.remainingPotentialPayoutMinor,
            partialCashOutKobo: existingBet.partialCashOutKobo + cashOutAmount,
          },
          include: { selections: true, settlement: true },
        });

        await tx.betStatusHistory.create({
          data: {
            betId: existingBet.id,
            fromStatus: 'PENDING',
            toStatus: 'PENDING',
            reason: `Partial cash-out ${pct}% (${settlementRef}) for ${Number(cashOutAmount)}`,
            actorId: userId,
          },
        });

        return { bet: updatedBet, wallet: updatedWallet, cashOutAmountKobo: cashOutAmount, isPartial: true };
      }

      const totalPaid = existingBet.partialCashOutKobo + cashOutAmount;
      await tx.settlement.create({
        data: {
          betId: existingBet.id,
          reference: settlementRef,
          outcome: 'CASHED_OUT',
          payoutKobo: totalPaid,
          ledgerTxId: ledgerTx.id,
          settledBy: `USER:${userId}`,
        },
      });

      const updatedBet = await tx.bet.update({
        where: { id: existingBet.id },
        data: {
          status: 'CASHED_OUT',
          payoutKobo: totalPaid,
          cashOutKobo: cashOutAmount,
          cashedOutAt: new Date(),
          settledAt: new Date(),
        },
        include: { selections: true, settlement: true },
      });

      await tx.betStatusHistory.create({
        data: {
          betId: existingBet.id,
          fromStatus: 'PENDING',
          toStatus: 'CASHED_OUT',
          reason: `Full cash-out (${settlementRef})`,
          actorId: userId,
        },
      });

      return { bet: updatedBet, wallet: updatedWallet, cashOutAmountKobo: cashOutAmount, isPartial: false };
    });

    this.walletService.emitWalletUpdate(userId, wallet);
    await this.notifications.create({
      userId,
      category: 'SETTLEMENT',
      title: `${isPartial ? 'Partial ' : ''}Bet Cashed Out: ${bet.reference}`,
      message: `Your bet ${bet.reference} returned ${formatMoney(cashOutAmountKobo, wallet.currency)} via ${isPartial ? `${pct}% partial` : 'full'} cash-out.`,
    });

    return {
      bet: this.serializeBet(bet),
      wallet,
      cashOutOfferKobo: Number(cashOutAmountKobo),
      isPartial,
    };
  }
}
