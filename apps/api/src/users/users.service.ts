import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { serializeWallet } from '../common/crypto.util';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        wallet: true,
        verifications: { orderBy: { createdAt: 'desc' }, take: 1 },
        rgLimit: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      dateOfBirth: user.dateOfBirth,
      status: user.status,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      twoFactorEnabled: user.twoFactorEnabled,
      referralCode: user.referralCode,
      createdAt: user.createdAt,
      profile: user.profile,
      wallet: user.wallet ? serializeWallet(user.wallet) : null,
      latestKyc: user.verifications[0] || null,
      rgLimit: user.rgLimit
        ? {
            dailyDepositLimitKobo: user.rgLimit.dailyDepositLimitKobo ? Number(user.rgLimit.dailyDepositLimitKobo) : null,
            weeklyDepositLimitKobo: user.rgLimit.weeklyDepositLimitKobo ? Number(user.rgLimit.weeklyDepositLimitKobo) : null,
            monthlyDepositLimitKobo: user.rgLimit.monthlyDepositLimitKobo ? Number(user.rgLimit.monthlyDepositLimitKobo) : null,
            dailyStakeLimitKobo: user.rgLimit.dailyStakeLimitKobo ? Number(user.rgLimit.dailyStakeLimitKobo) : null,
            weeklyStakeLimitKobo: user.rgLimit.weeklyStakeLimitKobo ? Number(user.rgLimit.weeklyStakeLimitKobo) : null,
            monthlyStakeLimitKobo: user.rgLimit.monthlyStakeLimitKobo ? Number(user.rgLimit.monthlyStakeLimitKobo) : null,
            dailyLossLimitKobo: user.rgLimit.dailyLossLimitKobo ? Number(user.rgLimit.dailyLossLimitKobo) : null,
            sessionLimitMinutes: user.rgLimit.sessionLimitMinutes,
            coolOffUntil: user.rgLimit.coolOffUntil,
          }
        : null,
    };
  }

  async updateMe(
    userId: string,
    dto: {
      fullName?: string;
      address?: string;
      city?: string;
      state?: string;
      notifyEmail?: boolean;
      notifySms?: boolean;
      notifyPush?: boolean;
      notifyOddsChanges?: boolean;
      notifyPromotions?: boolean;
    },
  ) {
    if (dto.fullName) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { fullName: dto.fullName.trim() },
      });
    }
    await this.prisma.userProfile.upsert({
      where: { userId },
      update: {
        ...(dto.address !== undefined ? { address: dto.address } : {}),
        ...(dto.city !== undefined ? { city: dto.city } : {}),
        ...(dto.state !== undefined ? { state: dto.state } : {}),
        ...(dto.notifyEmail !== undefined ? { notifyEmail: dto.notifyEmail } : {}),
        ...(dto.notifySms !== undefined ? { notifySms: dto.notifySms } : {}),
        ...(dto.notifyPush !== undefined ? { notifyPush: dto.notifyPush } : {}),
        ...(dto.notifyOddsChanges !== undefined ? { notifyOddsChanges: dto.notifyOddsChanges } : {}),
        ...(dto.notifyPromotions !== undefined ? { notifyPromotions: dto.notifyPromotions } : {}),
      },
      create: {
        userId,
        address: dto.address,
        city: dto.city,
        state: dto.state,
      },
    });
    return this.getMe(userId);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    await this.prisma.userSecurityEvent.create({
      data: { userId, eventType: 'PASSWORD_CHANGED' },
    });
    return { success: true };
  }

  async getDashboard(userId: string) {
    const [wallet, bets] = await Promise.all([
      this.prisma.wallet.findUniqueOrThrow({ where: { userId } }),
      this.prisma.bet.findMany({
        where: { userId },
        select: { status: true, stakeKobo: true, payoutKobo: true },
      }),
    ]);

    let activeCount = 0;
    let wonCount = 0;
    let lostCount = 0;
    let voidCount = 0;
    let totalStakedKobo = 0n;

    for (const b of bets) {
      totalStakedKobo += b.stakeKobo;
      if (b.status === 'PENDING' || b.status === 'PROCESSING') activeCount++;
      else if (b.status === 'WON') wonCount++;
      else if (b.status === 'LOST') lostCount++;
      else if (b.status === 'VOID' || b.status === 'CANCELLED') voidCount++;
    }

    return {
      wallet: serializeWallet(wallet),
      bettingSummary: {
        totalBets: bets.length,
        activeBets: activeCount,
        settledBets: bets.length - activeCount,
        winningBets: wonCount,
        losingBets: lostCount,
        cancelledOrVoidBets: voidCount,
        totalStakedKobo: Number(totalStakedKobo),
      },
    };
  }

  async getActivityStatement(userId: string) {
    const [bets, deposits, withdrawals] = await Promise.all([
      this.prisma.bet.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.deposit.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.withdrawal.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      bets: bets.map((b) => ({
        reference: b.reference,
        betType: b.betType,
        status: b.status,
        stakeKobo: Number(b.stakeKobo),
        combinedOddsScaled: b.combinedOddsScaled,
        payoutKobo: Number(b.payoutKobo),
        createdAt: b.createdAt,
      })),
      deposits: deposits.map((d) => ({
        reference: d.reference,
        amountKobo: Number(d.amountKobo),
        status: d.status,
        method: d.method,
        createdAt: d.createdAt,
      })),
      withdrawals: withdrawals.map((w) => ({
        reference: w.reference,
        amountKobo: Number(w.amountKobo),
        status: w.status,
        bankName: w.bankName,
        createdAt: w.createdAt,
      })),
    };
  }

  async getSecurityEvents(userId: string) {
    return this.prisma.userSecurityEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }
}
