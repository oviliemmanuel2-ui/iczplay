import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { formatMoney } from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { NotificationsService } from '../notifications/notifications.service';
import { generateRef } from '../common/crypto.util';

@Injectable()
export class PromotionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly notifications: NotificationsService,
  ) {}

  async listPromotions(userId?: string) {
    const promos = await this.prisma.promotion.findMany({
      where: { isActive: true, endsAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });

    let claimedIds = new Set<string>();
    if (userId) {
      const claims = await this.prisma.promotionClaim.findMany({
        where: { userId },
        select: { promotionId: true },
      });
      claimedIds = new Set(claims.map((c) => c.promotionId));
    }

    return promos.map((p) => ({
      ...p,
      bonusAmountKobo: Number(p.bonusAmountKobo),
      minDepositKobo: Number(p.minDepositKobo),
      claimed: claimedIds.has(p.id),
    }));
  }

  async claimByCode(userId: string, code: string) {
    const promo = await this.prisma.promotion.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!promo || !promo.isActive || promo.endsAt < new Date()) {
      throw new NotFoundException('Promotion code is invalid or expired');
    }

    const existing = await this.prisma.promotionClaim.findUnique({
      where: { promotionId_userId: { promotionId: promo.id, userId } },
    });
    if (existing) {
      throw new BadRequestException('You have already claimed this promotion');
    }

    const wallet = await this.prisma.wallet.findUniqueOrThrow({ where: { userId } });
    if (promo.minDepositKobo > 0n && wallet.totalDepositedKobo < promo.minDepositKobo) {
      throw new BadRequestException(
        `Minimum total deposits of ${formatMoney(promo.minDepositKobo, wallet.currency)} required for this bonus`,
      );
    }

    const claimRef = generateRef('PRM');
    const result = await this.prisma.$transaction(async (tx) => {
      const { ledgerTx, wallet: updatedWallet } = await this.walletService.creditPromoBonus(tx, {
        userId,
        amountKobo: promo.bonusAmountKobo,
        reference: claimRef,
        title: promo.title,
      });

      const claim = await tx.promotionClaim.create({
        data: {
          promotionId: promo.id,
          userId,
          amountKobo: promo.bonusAmountKobo,
          status: 'CREDITED',
          ledgerTxId: ledgerTx.id,
        },
      });

      return { claim, wallet: updatedWallet };
    });

    this.walletService.emitWalletUpdate(userId, result.wallet);
    await this.notifications.create({
      userId,
      category: 'PROMO',
      title: `Bonus Credited: ${promo.title}`,
      message: `${formatMoney(promo.bonusAmountKobo, result.wallet.currency)} demo bonus has been credited to your wallet.`,
    });

    return {
      claim: { ...result.claim, amountKobo: Number(result.claim.amountKobo) },
      wallet: result.wallet,
    };
  }

  async getReferrals(userId: string) {
    const [user, referrals] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { referralCode: true },
      }),
      this.prisma.referral.findMany({
        where: { referrerId: userId },
        include: {
          referredUser: { select: { fullName: true, createdAt: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      referralCode: user.referralCode,
      referrals: referrals.map((r) => ({
        ...r,
        bonusKobo: Number(r.bonusKobo),
      })),
    };
  }
}
