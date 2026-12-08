import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RiskService {
  constructor(private readonly prisma: PrismaService) {}

  async evaluateBet(userId: string, stakeKobo: bigint, potentialPayoutKobo: bigint) {
    if (stakeKobo >= 200000000n || potentialPayoutKobo >= 2000000000n) {
      await this.prisma.riskAlert.create({
        data: {
          userId,
          alertType: 'HIGH_STAKE',
          severity: stakeKobo >= 400000000n ? 'HIGH' : 'MEDIUM',
          description: `High stake/payout detected: stake ₦${Number(stakeKobo) / 100}, potential return ₦${Number(potentialPayoutKobo) / 100}`,
        },
      });
    }

    const recentCount = await this.prisma.bet.count({
      where: {
        userId,
        createdAt: { gte: new Date(Date.now() - 60 * 1000) },
      },
    });
    if (recentCount >= 8) {
      await this.prisma.riskAlert.create({
        data: {
          userId,
          alertType: 'RAPID_BETTING',
          severity: 'MEDIUM',
          description: `Customer placed ${recentCount} bets within 60 seconds`,
        },
      });
    }
  }
}
