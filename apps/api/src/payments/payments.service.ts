import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { formatMoney } from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ResponsibleGamblingService } from '../responsible-gambling/rg.service';
import { InternationalService } from '../international/international.service';
import {
  generateRef,
  signWebhookPayload,
  verifyWebhookSignature,
} from '../common/crypto.util';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly notifications: NotificationsService,
    private readonly rg: ResponsibleGamblingService,
    private readonly international: InternationalService,
  ) {}

  private get webhookSecret() {
    return process.env.WEBHOOK_SECRET || 'iczplay-demo-webhook-hmac-secret-2026';
  }

  private async getDemoModeFlags() {
    const settings = await this.prisma.systemSetting.findMany({
      where: { key: { in: ['DEMO_MODE', 'REAL_MONEY_ENABLED', 'MIN_DEPOSIT_KOBO', 'MAX_WITHDRAWAL_KOBO'] } },
    });
    const map = new Map(settings.map((s) => [s.key, s.value]));
    return {
      demoMode: (map.get('DEMO_MODE') ?? process.env.DEMO_MODE ?? 'true') === 'true',
      realMoneyEnabled: (map.get('REAL_MONEY_ENABLED') ?? process.env.REAL_MONEY_ENABLED ?? 'false') === 'true',
      minDepositKobo: BigInt(map.get('MIN_DEPOSIT_KOBO') ?? '50000'),
      maxWithdrawalKobo: BigInt(map.get('MAX_WITHDRAWAL_KOBO') ?? '200000000'),
    };
  }

  async initiateDeposit(
    userId: string,
    dto: { amountKobo: number; providerCode?: string; method?: string; realMoneyRequested?: boolean },
  ) {
    const flags = await this.getDemoModeFlags();
    if (dto.realMoneyRequested && (!flags.realMoneyEnabled || flags.demoMode)) {
      throw new ForbiddenException(
        'Real-money deposits are disabled in Demo Mode pending applicable gaming licensing and payment gateway approvals.',
      );
    }

    const userWallet = await this.prisma.wallet.findUnique({ where: { userId } });
    const currency = userWallet?.currency || 'USD';
    const curLimits = await this.international.getCurrencyLimits(currency);

    const amountKobo = BigInt(Math.round(dto.amountKobo));
    const minDeposit = flags.minDepositKobo ?? curLimits.minDepositMinor;
    if (amountKobo < minDeposit) {
      throw new BadRequestException(`Minimum deposit is ${formatMoney(minDeposit, currency)}`);
    }

    await this.rg.assertCanDeposit(userId, amountKobo);

    const providerCode = dto.providerCode || 'DEMO_GATEWAY';
    const provider = await this.prisma.paymentProvider.findUnique({ where: { code: providerCode } });
    if (!provider || !provider.isActive) {
      throw new BadRequestException('Selected payment provider is unavailable');
    }

    const reference = generateRef('DEP');
    const providerRef = generateRef('PGW');

    const deposit = await this.prisma.deposit.create({
      data: {
        reference,
        providerRef,
        userId,
        providerCode,
        method: dto.method || 'DEMO_INSTANT',
        amountKobo,
        currency,
        status: 'PENDING',
        isDemo: true,
      },
    });

    const webhookPayload = {
      eventType: 'charge.success',
      reference: deposit.reference,
      providerRef: deposit.providerRef,
      amountKobo: Number(deposit.amountKobo),
      currency,
    };
    const payloadStr = JSON.stringify(webhookPayload);
    const demoSignature = signWebhookPayload(payloadStr, this.webhookSecret);

    return {
      deposit: {
        id: deposit.id,
        reference: deposit.reference,
        providerRef: deposit.providerRef,
        providerCode: deposit.providerCode,
        method: deposit.method,
        amountKobo: Number(deposit.amountKobo),
        currency: deposit.currency,
        status: deposit.status,
        isDemo: deposit.isDemo,
        createdAt: deposit.createdAt,
      },
      demoCheckout: {
        instructions: 'Confirm simulated deposit via authenticated HMAC webhook',
        webhookPayload,
        demoSignature,
      },
    };
  }

  async processDepositWebhook(
    providerCode: string,
    signature: string,
    payload: {
      eventType: string;
      reference: string;
      providerRef?: string;
      amountKobo: number;
      currency: string;
    },
  ) {
    const payloadString = JSON.stringify(payload);
    const verified = verifyWebhookSignature(payloadString, signature, this.webhookSecret);

    await this.prisma.paymentWebhook.create({
      data: {
        providerCode,
        eventType: payload.eventType || 'charge.success',
        reference: payload.reference || 'UNKNOWN',
        signature: signature || '',
        verified,
        payload: payloadString,
        processed: false,
      },
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid payment webhook HMAC signature');
    }

    const deposit = await this.prisma.deposit.findUnique({
      where: { reference: payload.reference },
    });
    if (!deposit) {
      throw new NotFoundException(`Deposit reference ${payload.reference} not found`);
    }

    // Idempotent duplicate webhook guard
    if (deposit.status === 'COMPLETED') {
      return {
        idempotentReplay: true,
        status: 'COMPLETED',
        reference: deposit.reference,
        amountKobo: Number(deposit.amountKobo),
      };
    }

    if (BigInt(Math.round(payload.amountKobo)) !== deposit.amountKobo || payload.currency !== deposit.currency) {
      await this.prisma.deposit.update({
        where: { id: deposit.id },
        data: { status: 'FAILED' },
      });
      throw new BadRequestException('Webhook amount or currency mismatch');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.deposit.updateMany({
        where: { id: deposit.id, status: 'PENDING' },
        data: { status: 'PROCESSING' },
      });
      if (claimed.count === 0) {
        return null;
      }

      const { ledgerTx, wallet } = await this.walletService.creditDemoDeposit(tx, {
        userId: deposit.userId,
        amountKobo: deposit.amountKobo,
        reference: deposit.reference,
        description: `Demo deposit via ${providerCode} (${deposit.method})`,
      });

      const updatedDeposit = await tx.deposit.update({
        where: { id: deposit.id },
        data: {
          status: 'COMPLETED',
          ledgerTxId: ledgerTx.id,
          completedAt: new Date(),
        },
      });

      await tx.paymentWebhook.updateMany({
        where: { reference: deposit.reference, verified: true },
        data: { processed: true },
      });

      return { updatedDeposit, wallet };
    });

    if (!result) {
      const wallet = await this.walletService.getWallet(deposit.userId);
      return {
        idempotentReplay: true,
        status: 'COMPLETED',
        reference: deposit.reference,
        amountKobo: Number(deposit.amountKobo),
        wallet,
      };
    }

    this.walletService.emitWalletUpdate(deposit.userId, result.wallet);
    await this.notifications.create({
      userId: deposit.userId,
      category: 'DEPOSIT',
      title: 'Demo Deposit Credited',
      message: `${formatMoney(deposit.amountKobo, deposit.currency)} has been credited to your ICZPLAY demo wallet (Ref: ${deposit.reference}).`,
    });

    return {
      idempotentReplay: false,
      status: 'COMPLETED',
      reference: deposit.reference,
      amountKobo: Number(deposit.amountKobo),
      wallet: result.wallet,
    };
  }

  async confirmDemoDeposit(userId: string, reference: string) {
    const flags = await this.getDemoModeFlags();
    if (!flags.demoMode) {
      throw new ForbiddenException('Demo confirmation endpoint is disabled outside Demo Mode');
    }
    const deposit = await this.prisma.deposit.findUnique({ where: { reference } });
    if (!deposit || deposit.userId !== userId) {
      throw new NotFoundException('Deposit not found');
    }
    const payload = {
      eventType: 'charge.success',
      reference: deposit.reference,
      providerRef: deposit.providerRef || undefined,
      amountKobo: Number(deposit.amountKobo),
      currency: deposit.currency,
    };
    const sig = signWebhookPayload(JSON.stringify(payload), this.webhookSecret);
    return this.processDepositWebhook(deposit.providerCode, sig, payload);
  }

  async listDeposits(userId: string) {
    const items = await this.prisma.deposit.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return items.map((d) => ({
      ...d,
      amountKobo: Number(d.amountKobo),
    }));
  }

  async requestWithdrawal(
    userId: string,
    dto: { amountKobo: number; bankAccountId: string; realMoneyRequested?: boolean },
  ) {
    const flags = await this.getDemoModeFlags();
    if (dto.realMoneyRequested && (!flags.realMoneyEnabled || flags.demoMode)) {
      throw new ForbiddenException('Real-money withdrawals are disabled in Demo Mode');
    }

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { wallet: true },
    });
    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException(`Withdrawals unavailable while account status is ${user.status}`);
    }

    const currency = user.wallet?.currency || 'USD';
    const curLimits = await this.international.getCurrencyLimits(currency);
    const amountKobo = BigInt(Math.round(dto.amountKobo));
    const minWithdrawal = curLimits.minDepositMinor > 0n ? curLimits.minDepositMinor : 1000n;
    const maxWithdrawal = flags.maxWithdrawalKobo ?? curLimits.maxWithdrawalMinor;
    if (amountKobo < minWithdrawal) {
      throw new BadRequestException(`Minimum withdrawal is ${formatMoney(minWithdrawal, currency)}`);
    }
    if (amountKobo > maxWithdrawal) {
      throw new BadRequestException(`Maximum withdrawal is ${formatMoney(maxWithdrawal, currency)}`);
    }

    const bankAccount = await this.prisma.bankAccount.findFirst({
      where: { id: dto.bankAccountId, userId },
    });
    if (!bankAccount) {
      throw new NotFoundException('Bank account not found');
    }
    if (!bankAccount.isVerified) {
      throw new BadRequestException('Bank account must be verified before requesting a withdrawal');
    }

    const reference = generateRef('WDR');

    const result = await this.prisma.$transaction(async (tx) => {
      const { ledgerTx, wallet } = await this.walletService.reserveWithdrawal(tx, {
        userId,
        amountKobo,
        reference,
      });

      const withdrawal = await tx.withdrawal.create({
        data: {
          reference,
          userId,
          bankAccountId: bankAccount.id,
          bankName: bankAccount.bankName,
          accountNumber: bankAccount.accountNumber,
          accountName: bankAccount.accountName,
          amountKobo,
          currency,
          status: 'PENDING',
          isDemo: true,
          reserveTxId: ledgerTx.id,
        },
      });

      if (amountKobo >= curLimits.maxWithdrawalMinor / 2n) {
        await tx.riskAlert.create({
          data: {
            userId,
            alertType: 'UNUSUAL_WITHDRAWAL',
            severity: 'HIGH',
            description: `Large withdrawal request of ${formatMoney(amountKobo, currency)} (${reference})`,
          },
        });
      }

      return { withdrawal, wallet };
    });

    this.walletService.emitWalletUpdate(userId, result.wallet);
    await this.notifications.create({
      userId,
      category: 'WITHDRAWAL',
      title: 'Withdrawal Request Submitted',
      message: `Your withdrawal of ${formatMoney(amountKobo, currency)} (${reference}) has reserved funds and is pending review.`,
    });

    return {
      withdrawal: {
        ...result.withdrawal,
        amountKobo: Number(result.withdrawal.amountKobo),
      },
      wallet: result.wallet,
    };
  }

  async listWithdrawals(userId: string) {
    const items = await this.prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return items.map((w) => ({
      ...w,
      amountKobo: Number(w.amountKobo),
    }));
  }
}
