import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { serializeWallet } from '../common/crypto.util';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getWallet(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');
    return serializeWallet(wallet);
  }

  async getTransactions(userId: string, type?: string, limit = 50) {
    const accounts = await this.prisma.ledgerAccount.findMany({
      where: { userId },
      select: { id: true, code: true },
    });
    const accountIds = accounts.map((a) => a.id);

    const entries = await this.prisma.ledgerEntry.findMany({
      where: {
        accountId: { in: accountIds },
        ...(type ? { transaction: { type } } : {}),
      },
      include: {
        transaction: true,
        account: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return entries.map((e) => ({
      id: e.id,
      transactionId: e.transactionId,
      reference: e.transaction.reference,
      type: e.transaction.type,
      description: e.transaction.description,
      accountCode: e.account.code,
      direction: e.direction,
      amountKobo: Number(e.amountKobo),
      isDemo: e.transaction.isDemo,
      createdAt: e.createdAt,
    }));
  }

  async creditDemoDeposit(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string; description: string },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-DEP-${params.reference}`,
      type: 'DEMO_DEPOSIT',
      description: params.description,
      isDemo: true,
      entries: [
        { accountCode: 'SYS_DEMO_CASH_CLEARING', direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });

    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        availableBalanceKobo: { increment: params.amountKobo },
        totalDepositedKobo: { increment: params.amountKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async reserveBetStake(
    tx: Prisma.TransactionClient,
    params: { userId: string; stakeKobo: bigint; betReference: string },
  ) {
    const updated = await tx.wallet.updateMany({
      where: {
        userId: params.userId,
        availableBalanceKobo: { gte: params.stakeKobo },
      },
      data: {
        availableBalanceKobo: { decrement: params.stakeKobo },
        reservedBalanceKobo: { increment: params.stakeKobo },
      },
    });
    if (updated.count === 0) {
      throw new BadRequestException('Insufficient available wallet balance');
    }

    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-BET-RES-${params.betReference}`,
      type: 'BET_RESERVE',
      description: `Reserve stake for bet ${params.betReference}`,
      isDemo: true,
      entries: [
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'DEBIT', amountKobo: params.stakeKobo },
        { accountCode: `USER_RESERVED:${params.userId}`, direction: 'CREDIT', amountKobo: params.stakeKobo },
      ],
    });

    const wallet = await tx.wallet.findUniqueOrThrow({ where: { userId: params.userId } });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async settleBetWin(
    tx: Prisma.TransactionClient,
    params: { userId: string; stakeKobo: bigint; payoutKobo: bigint; betReference: string },
  ) {
    const profitKobo = params.payoutKobo - params.stakeKobo;
    const entries: Array<{ accountCode: string; direction: 'DEBIT' | 'CREDIT'; amountKobo: bigint }> = [
      { accountCode: `USER_RESERVED:${params.userId}`, direction: 'DEBIT', amountKobo: params.stakeKobo },
    ];
    if (profitKobo > 0n) {
      entries.push({ accountCode: 'SYS_HOUSE_REVENUE', direction: 'DEBIT', amountKobo: profitKobo });
      entries.push({ accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.payoutKobo });
    } else if (profitKobo === 0n) {
      entries.push({ accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.payoutKobo });
    } else {
      // Edge case: payout < stake (e.g., partial refund)
      entries.push({ accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.payoutKobo });
      entries.push({ accountCode: 'SYS_HOUSE_REVENUE', direction: 'CREDIT', amountKobo: -profitKobo });
    }

    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-SET-WIN-${params.betReference}`,
      type: 'BET_WIN',
      description: `Winning settlement for bet ${params.betReference}`,
      isDemo: true,
      entries,
    });

    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        reservedBalanceKobo: { decrement: params.stakeKobo },
        availableBalanceKobo: { increment: params.payoutKobo },
        totalWinningsKobo: { increment: params.payoutKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async settleBetLoss(
    tx: Prisma.TransactionClient,
    params: { userId: string; stakeKobo: bigint; betReference: string },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-SET-LOSS-${params.betReference}`,
      type: 'BET_LOSS',
      description: `Loss settlement for bet ${params.betReference}`,
      isDemo: true,
      entries: [
        { accountCode: `USER_RESERVED:${params.userId}`, direction: 'DEBIT', amountKobo: params.stakeKobo },
        { accountCode: 'SYS_HOUSE_REVENUE', direction: 'CREDIT', amountKobo: params.stakeKobo },
      ],
    });

    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        reservedBalanceKobo: { decrement: params.stakeKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async settleBetVoid(
    tx: Prisma.TransactionClient,
    params: { userId: string; stakeKobo: bigint; betReference: string },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-SET-VOID-${params.betReference}`,
      type: 'BET_VOID_REFUND',
      description: `Void stake refund for bet ${params.betReference}`,
      isDemo: true,
      entries: [
        { accountCode: `USER_RESERVED:${params.userId}`, direction: 'DEBIT', amountKobo: params.stakeKobo },
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.stakeKobo },
      ],
    });

    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        reservedBalanceKobo: { decrement: params.stakeKobo },
        availableBalanceKobo: { increment: params.stakeKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async settleBetCashOut(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      stakeKobo: bigint;
      cashOutKobo: bigint;
      betReference: string;
      cashOutReference?: string;
    },
  ) {
    const diff = params.cashOutKobo - params.stakeKobo;
    const entries: Array<{ accountCode: string; direction: 'DEBIT' | 'CREDIT'; amountKobo: bigint }> = [
      { accountCode: `USER_RESERVED:${params.userId}`, direction: 'DEBIT', amountKobo: params.stakeKobo },
      { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.cashOutKobo },
    ];
    if (diff > 0n) {
      entries.push({ accountCode: 'SYS_HOUSE_REVENUE', direction: 'DEBIT', amountKobo: diff });
    } else if (diff < 0n) {
      entries.push({ accountCode: 'SYS_HOUSE_REVENUE', direction: 'CREDIT', amountKobo: -diff });
    }

    const refSuffix = params.cashOutReference || params.betReference;
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-CASHOUT-${refSuffix}`,
      type: 'BET_CASHOUT',
      description: `Cash-out settlement for bet ${params.betReference} (${refSuffix})`,
      isDemo: true,
      entries,
    });

    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        reservedBalanceKobo: { decrement: params.stakeKobo },
        availableBalanceKobo: { increment: params.cashOutKobo },
        totalWinningsKobo: { increment: params.cashOutKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async settleCasinoDebit(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string; gameSlug: string },
  ) {
    const updated = await tx.wallet.updateMany({
      where: {
        userId: params.userId,
        availableBalanceKobo: { gte: params.amountKobo },
      },
      data: {
        availableBalanceKobo: { decrement: params.amountKobo },
      },
    });
    if (updated.count === 0) {
      throw new BadRequestException('Insufficient available balance for casino wager');
    }

    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-CASINO-BET-${params.reference}`,
      type: 'BET_RESERVE',
      description: `Casino wager on ${params.gameSlug} (${params.reference})`,
      isDemo: true,
      entries: [
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: 'SYS_HOUSE_REVENUE', direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });
    const wallet = await tx.wallet.findUniqueOrThrow({ where: { userId: params.userId } });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async settleCasinoCredit(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string; gameSlug: string; type: 'WIN' | 'REFUND' },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-CASINO-${params.type}-${params.reference}`,
      type: params.type === 'REFUND' ? 'BET_VOID_REFUND' : 'BET_WIN',
      description: `Casino ${params.type.toLowerCase()} on ${params.gameSlug} (${params.reference})`,
      isDemo: true,
      entries: [
        { accountCode: 'SYS_HOUSE_REVENUE', direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });
    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        availableBalanceKobo: { increment: params.amountKobo },
        ...(params.type === 'WIN' ? { totalWinningsKobo: { increment: params.amountKobo } } : {}),
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async adjustSettledBet(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      stakeKobo: bigint;
      previousPayoutKobo: bigint;
      newPayoutKobo: bigint;
      betReference: string;
      adjustmentId: string;
    },
  ) {
    const diff = params.newPayoutKobo - params.previousPayoutKobo;
    let ledgerTxId: string | undefined;

    if (diff > 0n) {
      const ltx = await this.ledger.postTransaction(tx, {
        reference: `LTX-ADJ-${params.adjustmentId}`,
        type: 'SETTLEMENT_ADJUSTMENT',
        description: `Admin settlement upward adjustment for ${params.betReference}`,
        isDemo: true,
        entries: [
          { accountCode: 'SYS_HOUSE_REVENUE', direction: 'DEBIT', amountKobo: diff },
          { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: diff },
        ],
      });
      ledgerTxId = ltx.id;
      await tx.wallet.update({
        where: { userId: params.userId },
        data: {
          availableBalanceKobo: { increment: diff },
          totalWinningsKobo: { increment: diff },
        },
      });
    } else if (diff < 0n) {
      const clawback = -diff;
      const w = await tx.wallet.findUniqueOrThrow({ where: { userId: params.userId } });
      if (w.availableBalanceKobo < clawback) {
        throw new BadRequestException(
          'Insufficient customer available balance to claw back previous payout during adjustment',
        );
      }
      const ltx = await this.ledger.postTransaction(tx, {
        reference: `LTX-ADJ-${params.adjustmentId}`,
        type: 'SETTLEMENT_ADJUSTMENT',
        description: `Admin settlement clawback adjustment for ${params.betReference}`,
        isDemo: true,
        entries: [
          { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'DEBIT', amountKobo: clawback },
          { accountCode: 'SYS_HOUSE_REVENUE', direction: 'CREDIT', amountKobo: clawback },
        ],
      });
      ledgerTxId = ltx.id;
      await tx.wallet.update({
        where: { userId: params.userId },
        data: {
          availableBalanceKobo: { decrement: clawback },
          totalWinningsKobo: { decrement: clawback },
        },
      });
    }

    const wallet = await tx.wallet.findUniqueOrThrow({ where: { userId: params.userId } });
    return { ledgerTxId, wallet: serializeWallet(wallet) };
  }

  async reserveWithdrawal(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string },
  ) {
    const updated = await tx.wallet.updateMany({
      where: {
        userId: params.userId,
        availableBalanceKobo: { gte: params.amountKobo },
      },
      data: {
        availableBalanceKobo: { decrement: params.amountKobo },
        reservedBalanceKobo: { increment: params.amountKobo },
      },
    });
    if (updated.count === 0) {
      throw new BadRequestException('Insufficient available balance for withdrawal');
    }

    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-WDR-RES-${params.reference}`,
      type: 'WITHDRAWAL_RESERVE',
      description: `Reserve withdrawal ${params.reference}`,
      isDemo: true,
      entries: [
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: `USER_RESERVED:${params.userId}`, direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });
    const wallet = await tx.wallet.findUniqueOrThrow({ where: { userId: params.userId } });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async finalizeWithdrawal(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-WDR-FIN-${params.reference}`,
      type: 'WITHDRAWAL_FINALIZE',
      description: `Finalize withdrawal ${params.reference}`,
      isDemo: true,
      entries: [
        { accountCode: `USER_RESERVED:${params.userId}`, direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: 'SYS_DEMO_CASH_CLEARING', direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });
    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        reservedBalanceKobo: { decrement: params.amountKobo },
        totalWithdrawnKobo: { increment: params.amountKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async reverseWithdrawal(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string; reason: string },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-WDR-REV-${params.reference}`,
      type: 'WITHDRAWAL_REVERSAL',
      description: `Reverse withdrawal ${params.reference}: ${params.reason}`,
      isDemo: true,
      entries: [
        { accountCode: `USER_RESERVED:${params.userId}`, direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });
    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        reservedBalanceKobo: { decrement: params.amountKobo },
        availableBalanceKobo: { increment: params.amountKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  async creditPromoBonus(
    tx: Prisma.TransactionClient,
    params: { userId: string; amountKobo: bigint; reference: string; title: string },
  ) {
    const ledgerTx = await this.ledger.postTransaction(tx, {
      reference: `LTX-PROMO-${params.reference}`,
      type: 'PROMO_BONUS',
      description: `Promotional credit: ${params.title}`,
      isDemo: true,
      entries: [
        { accountCode: 'SYS_PROMO_EXPENSE', direction: 'DEBIT', amountKobo: params.amountKobo },
        { accountCode: `USER_AVAILABLE:${params.userId}`, direction: 'CREDIT', amountKobo: params.amountKobo },
      ],
    });
    const wallet = await tx.wallet.update({
      where: { userId: params.userId },
      data: {
        availableBalanceKobo: { increment: params.amountKobo },
      },
    });
    return { ledgerTx, wallet: serializeWallet(wallet) };
  }

  emitWalletUpdate(userId: string, wallet: ReturnType<typeof serializeWallet>) {
    this.realtime.emitWalletUpdated(userId, wallet as unknown as Record<string, unknown>);
  }

  // Bank Accounts
  async listBankAccounts(userId: string) {
    return this.prisma.bankAccount.findMany({
      where: { userId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async addBankAccount(
    userId: string,
    dto: { bankName: string; bankCode: string; accountNumber: string; accountName: string },
  ) {
    const count = await this.prisma.bankAccount.count({ where: { userId } });
    return this.prisma.bankAccount.create({
      data: {
        userId,
        bankName: dto.bankName,
        bankCode: dto.bankCode,
        accountNumber: dto.accountNumber,
        accountName: dto.accountName.toUpperCase(),
        isVerified: true, // Demo sandbox verification
        isPrimary: count === 0,
      },
    });
  }

  async deleteBankAccount(userId: string, id: string) {
    await this.prisma.bankAccount.deleteMany({ where: { id, userId } });
    return { success: true };
  }
}
