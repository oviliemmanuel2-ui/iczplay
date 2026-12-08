import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ResponsibleGamblingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private serializeLimit(l: {
    id: string;
    userId: string;
    dailyDepositLimitKobo: bigint | null;
    weeklyDepositLimitKobo: bigint | null;
    monthlyDepositLimitKobo: bigint | null;
    dailyStakeLimitKobo: bigint | null;
    weeklyStakeLimitKobo: bigint | null;
    monthlyStakeLimitKobo: bigint | null;
    dailyLossLimitKobo: bigint | null;
    sessionLimitMinutes: number | null;
    coolOffUntil: Date | null;
    updatedAt: Date;
  }) {
    return {
      id: l.id,
      userId: l.userId,
      dailyDepositLimitKobo: l.dailyDepositLimitKobo !== null ? Number(l.dailyDepositLimitKobo) : null,
      weeklyDepositLimitKobo: l.weeklyDepositLimitKobo !== null ? Number(l.weeklyDepositLimitKobo) : null,
      monthlyDepositLimitKobo: l.monthlyDepositLimitKobo !== null ? Number(l.monthlyDepositLimitKobo) : null,
      dailyStakeLimitKobo: l.dailyStakeLimitKobo !== null ? Number(l.dailyStakeLimitKobo) : null,
      weeklyStakeLimitKobo: l.weeklyStakeLimitKobo !== null ? Number(l.weeklyStakeLimitKobo) : null,
      monthlyStakeLimitKobo: l.monthlyStakeLimitKobo !== null ? Number(l.monthlyStakeLimitKobo) : null,
      dailyLossLimitKobo: l.dailyLossLimitKobo !== null ? Number(l.dailyLossLimitKobo) : null,
      sessionLimitMinutes: l.sessionLimitMinutes,
      coolOffUntil: l.coolOffUntil,
      updatedAt: l.updatedAt,
    };
  }

  async getLimits(userId: string) {
    const limit = await this.prisma.responsibleGamblingLimit.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
    const exclusions = await this.prisma.selfExclusion.findMany({
      where: { userId, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    return {
      limits: this.serializeLimit(limit),
      activeExclusions: exclusions,
    };
  }

  async updateLimits(
    userId: string,
    dto: {
      dailyDepositLimitKobo?: number | null;
      weeklyDepositLimitKobo?: number | null;
      monthlyDepositLimitKobo?: number | null;
      dailyStakeLimitKobo?: number | null;
      weeklyStakeLimitKobo?: number | null;
      monthlyStakeLimitKobo?: number | null;
      dailyLossLimitKobo?: number | null;
      sessionLimitMinutes?: number | null;
    },
  ) {
    const toBigIntOrNull = (val?: number | null) =>
      val === undefined ? undefined : val === null ? null : BigInt(Math.round(val));

    const limit = await this.prisma.responsibleGamblingLimit.upsert({
      where: { userId },
      update: {
        ...(dto.dailyDepositLimitKobo !== undefined ? { dailyDepositLimitKobo: toBigIntOrNull(dto.dailyDepositLimitKobo) } : {}),
        ...(dto.weeklyDepositLimitKobo !== undefined ? { weeklyDepositLimitKobo: toBigIntOrNull(dto.weeklyDepositLimitKobo) } : {}),
        ...(dto.monthlyDepositLimitKobo !== undefined ? { monthlyDepositLimitKobo: toBigIntOrNull(dto.monthlyDepositLimitKobo) } : {}),
        ...(dto.dailyStakeLimitKobo !== undefined ? { dailyStakeLimitKobo: toBigIntOrNull(dto.dailyStakeLimitKobo) } : {}),
        ...(dto.weeklyStakeLimitKobo !== undefined ? { weeklyStakeLimitKobo: toBigIntOrNull(dto.weeklyStakeLimitKobo) } : {}),
        ...(dto.monthlyStakeLimitKobo !== undefined ? { monthlyStakeLimitKobo: toBigIntOrNull(dto.monthlyStakeLimitKobo) } : {}),
        ...(dto.dailyLossLimitKobo !== undefined ? { dailyLossLimitKobo: toBigIntOrNull(dto.dailyLossLimitKobo) } : {}),
        ...(dto.sessionLimitMinutes !== undefined ? { sessionLimitMinutes: dto.sessionLimitMinutes } : {}),
      },
      create: {
        userId,
        dailyDepositLimitKobo: toBigIntOrNull(dto.dailyDepositLimitKobo) ?? null,
        weeklyDepositLimitKobo: toBigIntOrNull(dto.weeklyDepositLimitKobo) ?? null,
        monthlyDepositLimitKobo: toBigIntOrNull(dto.monthlyDepositLimitKobo) ?? null,
        dailyStakeLimitKobo: toBigIntOrNull(dto.dailyStakeLimitKobo) ?? null,
        weeklyStakeLimitKobo: toBigIntOrNull(dto.weeklyStakeLimitKobo) ?? null,
        monthlyStakeLimitKobo: toBigIntOrNull(dto.monthlyStakeLimitKobo) ?? null,
        dailyLossLimitKobo: toBigIntOrNull(dto.dailyLossLimitKobo) ?? null,
        sessionLimitMinutes: dto.sessionLimitMinutes ?? null,
      },
    });

    return this.serializeLimit(limit);
  }

  async setTimeout(userId: string, hours: number) {
    if (hours < 1 || hours > 720) {
      throw new BadRequestException('Timeout duration must be between 1 and 720 hours');
    }
    const coolOffUntil = new Date(Date.now() + hours * 3600 * 1000);
    const limit = await this.prisma.responsibleGamblingLimit.upsert({
      where: { userId },
      update: { coolOffUntil },
      create: { userId, coolOffUntil },
    });
    await this.notifications.create({
      userId,
      category: 'SECURITY',
      title: 'Responsible Gambling Cool-Off Active',
      message: `A ${hours}-hour betting cool-off period has been activated until ${coolOffUntil.toISOString()}.`,
    });
    return this.serializeLimit(limit);
  }

  async selfExclude(userId: string, type: 'TEMPORARY' | 'PERMANENT', days?: number, reason?: string) {
    const endsAt = type === 'TEMPORARY' ? new Date(Date.now() + (days || 30) * 86400 * 1000) : null;
    await this.prisma.$transaction(async (tx) => {
      await tx.selfExclusion.create({
        data: {
          userId,
          type,
          reason: reason || 'Customer requested self-exclusion',
          endsAt,
          isActive: true,
        },
      });
      await tx.user.update({
        where: { id: userId },
        data: { status: 'SELF_EXCLUDED' },
      });
    });

    await this.notifications.create({
      userId,
      category: 'SECURITY',
      title: 'Self-Exclusion Activated',
      message:
        type === 'PERMANENT'
          ? 'Your account has been permanently self-excluded from betting.'
          : `Temporary self-exclusion active until ${endsAt?.toISOString()}.`,
    });

    return { success: true, type, endsAt };
  }

  async closeAccount(userId: string, reason?: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { status: 'CLOSED' },
    });
    await this.prisma.userSession.updateMany({
      where: { userId },
      data: { isRevoked: true },
    });
    await this.prisma.userSecurityEvent.create({
      data: { userId, eventType: 'ACCOUNT_CLOSED', metadata: JSON.stringify({ reason }) },
    });
    return { success: true, status: 'CLOSED' };
  }

  async assertCanDeposit(userId: string, amountKobo: bigint) {
    const [user, rg] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      this.prisma.responsibleGamblingLimit.findUnique({ where: { userId } }),
    ]);

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException(`Deposits are disabled while account status is ${user.status}`);
    }

    if (rg?.dailyDepositLimitKobo) {
      const since = new Date(Date.now() - 24 * 3600 * 1000);
      const agg = await this.prisma.deposit.aggregate({
        where: { userId, status: 'COMPLETED', createdAt: { gte: since } },
        _sum: { amountKobo: true },
      });
      const spent = agg._sum.amountKobo ?? 0n;
      if (spent + amountKobo > rg.dailyDepositLimitKobo) {
        throw new ForbiddenException('Deposit exceeds your configured daily responsible-gambling deposit limit');
      }
    }
  }

  async assertCanBet(userId: string, stakeKobo: bigint) {
    const [user, rg, activeExclusion] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      this.prisma.responsibleGamblingLimit.findUnique({ where: { userId } }),
      this.prisma.selfExclusion.findFirst({
        where: {
          userId,
          isActive: true,
          OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
        },
      }),
    ]);

    if (activeExclusion || user.status === 'SELF_EXCLUDED') {
      throw new ForbiddenException('Betting blocked: Responsible-gambling self-exclusion is active');
    }
    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException(`Betting blocked: Account status is ${user.status}`);
    }
    if (rg?.coolOffUntil && rg.coolOffUntil > new Date()) {
      throw new ForbiddenException(
        `Betting blocked: Cool-off timeout active until ${rg.coolOffUntil.toISOString()}`,
      );
    }

    const now = Date.now();
    if (rg?.dailyStakeLimitKobo) {
      const agg = await this.prisma.bet.aggregate({
        where: { userId, createdAt: { gte: new Date(now - 24 * 3600 * 1000) } },
        _sum: { stakeKobo: true },
      });
      if ((agg._sum.stakeKobo ?? 0n) + stakeKobo > rg.dailyStakeLimitKobo) {
        throw new ForbiddenException('Bet exceeds your daily responsible-gambling stake limit');
      }
    }
    if (rg?.weeklyStakeLimitKobo) {
      const agg = await this.prisma.bet.aggregate({
        where: { userId, createdAt: { gte: new Date(now - 7 * 86400 * 1000) } },
        _sum: { stakeKobo: true },
      });
      if ((agg._sum.stakeKobo ?? 0n) + stakeKobo > rg.weeklyStakeLimitKobo) {
        throw new ForbiddenException('Bet exceeds your weekly responsible-gambling stake limit');
      }
    }
    if (rg?.dailyLossLimitKobo) {
      const lostBets = await this.prisma.bet.aggregate({
        where: {
          userId,
          status: 'LOST',
          settledAt: { gte: new Date(now - 24 * 3600 * 1000) },
        },
        _sum: { stakeKobo: true },
      });
      if ((lostBets._sum.stakeKobo ?? 0n) >= rg.dailyLossLimitKobo) {
        throw new ForbiddenException('Daily responsible-gambling loss limit reached');
      }
    }
  }
}
