import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  calculateCombinedOddsScaled,
  calculatePotentialPayoutKobo,
  formatMoney,
} from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { ResponsibleGamblingService } from '../responsible-gambling/rg.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RiskService } from '../risk/risk.service';
import { InternationalService } from '../international/international.service';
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
      betType?: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR';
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
    const stakeKobo = BigInt(Math.round(dto.stakeKobo));

    // 3. Currency / System limits
    const [settings, curLimits] = await Promise.all([
      this.prisma.systemSetting.findMany({
        where: { key: { in: ['MIN_STAKE_KOBO', 'MAX_STAKE_KOBO', 'MAX_PAYOUT_KOBO'] } },
      }),
      this.international.getCurrencyLimits(currency),
    ]);
    const setMap = new Map(settings.map((s) => [s.key, s.value]));
    const minStake = setMap.has('MIN_STAKE_KOBO')
      ? BigInt(setMap.get('MIN_STAKE_KOBO')!)
      : curLimits.minStakeMinor;
    const maxStake = setMap.has('MAX_STAKE_KOBO')
      ? BigInt(setMap.get('MAX_STAKE_KOBO')!)
      : curLimits.maxStakeMinor;
    const maxPayout = setMap.has('MAX_PAYOUT_KOBO')
      ? BigInt(setMap.get('MAX_PAYOUT_KOBO')!)
      : curLimits.maxPayoutMinor;

    if (stakeKobo < minStake) {
      throw new BadRequestException(`Minimum stake is ${formatMoney(minStake, currency)}`);
    }
    if (stakeKobo > maxStake) {
      throw new BadRequestException(`Maximum stake is ${formatMoney(maxStake, currency)}`);
    }

    // 4. Responsible gambling limits & self-exclusion check
    await this.rg.assertCanBet(userId, stakeKobo);

    // 5. Duplicate event check within same accumulator
    const eventIds = dto.selections.map((s) => s.eventId);
    if (new Set(eventIds).size !== eventIds.length) {
      throw new BadRequestException('Multiple selections from the same match cannot be combined in one accumulator');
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

    if (oddsChanges.length > 0) {
      throw new ConflictException({
        code: 'ODDS_CHANGED',
        message: 'Odds have changed since you added selections to your slip',
        oddsChanges,
      });
    }

    const oddsList = acceptedSelections.map((s) => s.oddsScaled);
    const combinedOddsScaled = calculateCombinedOddsScaled(oddsList);
    const potentialPayoutKobo = calculatePotentialPayoutKobo(stakeKobo, oddsList);

    if (potentialPayoutKobo > maxPayout) {
      throw new BadRequestException(
        `Potential payout ${formatMoney(potentialPayoutKobo, currency)} exceeds maximum authorized payout of ${formatMoney(maxPayout, currency)}`,
      );
    }

    const betType =
      acceptedSelections.length === 1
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
}
