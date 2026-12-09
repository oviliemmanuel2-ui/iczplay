import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface LedgerPostingEntry {
  accountCode: string;
  direction: 'DEBIT' | 'CREDIT';
  amountKobo: bigint;
}

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  private isDebitNormal(accountType: string): boolean {
    return accountType === 'ASSET' || accountType === 'EXPENSE';
  }

  async ensureUserLedgerAccounts(
    tx: Prisma.TransactionClient,
    userId: string,
    email: string,
    currency = 'USD',
  ) {
    await tx.ledgerAccount.upsert({
      where: { code: `USER_AVAILABLE:${userId}` },
      update: {},
      create: {
        code: `USER_AVAILABLE:${userId}`,
        name: `User Available Wallet (${email})`,
        accountType: 'LIABILITY',
        userId,
        currency,
      },
    });
    await tx.ledgerAccount.upsert({
      where: { code: `USER_RESERVED:${userId}` },
      update: {},
      create: {
        code: `USER_RESERVED:${userId}`,
        name: `User Reserved Wallet (${email})`,
        accountType: 'LIABILITY',
        userId,
        currency,
      },
    });
  }

  async postTransaction(
    tx: Prisma.TransactionClient,
    params: {
      reference: string;
      type: string;
      description: string;
      metadata?: Record<string, unknown>;
      isDemo?: boolean;
      entries: LedgerPostingEntry[];
    },
  ) {
    if (!params.entries || params.entries.length < 2) {
      throw new BadRequestException('Double-entry transaction requires at least 2 entries');
    }

    let totalDebits = 0n;
    let totalCredits = 0n;

    for (const entry of params.entries) {
      if (entry.amountKobo <= 0n) {
        throw new BadRequestException('Ledger entry amount must be strictly positive');
      }
      if (entry.direction === 'DEBIT') totalDebits += entry.amountKobo;
      else if (entry.direction === 'CREDIT') totalCredits += entry.amountKobo;
      else throw new BadRequestException(`Invalid ledger direction: ${entry.direction}`);
    }

    if (totalDebits !== totalCredits) {
      throw new BadRequestException(
        `Unbalanced ledger transaction ${params.reference}: debits=${totalDebits}, credits=${totalCredits}`,
      );
    }

    const existing = await tx.ledgerTransaction.findUnique({
      where: { reference: params.reference },
    });
    if (existing) {
      return existing;
    }

    const accountCodes = Array.from(new Set(params.entries.map((e) => e.accountCode)));
    const accounts = await tx.ledgerAccount.findMany({
      where: { code: { in: accountCodes } },
    });
    const accountMap = new Map(accounts.map((a) => [a.code, a]));

    for (const code of accountCodes) {
      if (!accountMap.has(code)) {
        throw new BadRequestException(`Missing ledger account: ${code}`);
      }
    }

    const ledgerTx = await tx.ledgerTransaction.create({
      data: {
        reference: params.reference,
        type: params.type,
        description: params.description,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        isDemo: params.isDemo ?? true,
        entries: {
          create: params.entries.map((e) => ({
            accountId: accountMap.get(e.accountCode)!.id,
            direction: e.direction,
            amountKobo: e.amountKobo,
          })),
        },
      },
    });

    for (const entry of params.entries) {
      const account = accountMap.get(entry.accountCode)!;
      const debitNormal = this.isDebitNormal(account.accountType);
      const delta =
        (debitNormal && entry.direction === 'DEBIT') ||
        (!debitNormal && entry.direction === 'CREDIT')
          ? entry.amountKobo
          : -entry.amountKobo;

      await tx.ledgerAccount.update({
        where: { id: account.id },
        data: { balanceKobo: { increment: delta } },
      });
    }

    return ledgerTx;
  }

  async reconcile() {
    const [entries, accounts, wallets] = await Promise.all([
      this.prisma.ledgerEntry.findMany(),
      this.prisma.ledgerAccount.findMany(),
      this.prisma.wallet.findMany(),
    ]);

    let totalDebits = 0n;
    let totalCredits = 0n;
    const computedByAccountId = new Map<string, bigint>();
    const accountById = new Map(accounts.map((a) => [a.id, a]));
    const accountByCode = new Map(accounts.map((a) => [a.code, a]));

    for (const entry of entries) {
      if (entry.direction === 'DEBIT') totalDebits += entry.amountKobo;
      else totalCredits += entry.amountKobo;

      const acc = accountById.get(entry.accountId);
      if (!acc) continue;
      const debitNormal = this.isDebitNormal(acc.accountType);
      const sign =
        (debitNormal && entry.direction === 'DEBIT') ||
        (!debitNormal && entry.direction === 'CREDIT')
          ? 1n
          : -1n;
      computedByAccountId.set(
        entry.accountId,
        (computedByAccountId.get(entry.accountId) ?? 0n) + sign * entry.amountKobo,
      );
    }

    const accountMismatches: Array<{ code: string; stored: number; computed: number }> = [];
    for (const acc of accounts) {
      const computed = computedByAccountId.get(acc.id) ?? 0n;
      if (acc.balanceKobo !== computed) {
        accountMismatches.push({
          code: acc.code,
          stored: Number(acc.balanceKobo),
          computed: Number(computed),
        });
      }
    }

    const walletMismatches: Array<{ userId: string; field: string; wallet: number; ledger: number }> = [];
    for (const w of wallets) {
      const availAcc = accountByCode.get(`USER_AVAILABLE:${w.userId}`);
      const resAcc = accountByCode.get(`USER_RESERVED:${w.userId}`);
      const availLedger = availAcc ? (computedByAccountId.get(availAcc.id) ?? 0n) : 0n;
      const resLedger = resAcc ? (computedByAccountId.get(resAcc.id) ?? 0n) : 0n;

      if (w.availableBalanceKobo !== availLedger) {
        walletMismatches.push({
          userId: w.userId,
          field: 'availableBalanceKobo',
          wallet: Number(w.availableBalanceKobo),
          ledger: Number(availLedger),
        });
      }
      if (w.reservedBalanceKobo !== resLedger) {
        walletMismatches.push({
          userId: w.userId,
          field: 'reservedBalanceKobo',
          wallet: Number(w.reservedBalanceKobo),
          ledger: Number(resLedger),
        });
      }
    }

    return {
      isBalanced:
        totalDebits === totalCredits &&
        accountMismatches.length === 0 &&
        walletMismatches.length === 0,
      totalDebitsKobo: Number(totalDebits),
      totalCreditsKobo: Number(totalCredits),
      ledgerEntriesCount: entries.length,
      accountsChecked: accounts.length,
      walletsChecked: wallets.length,
      accountMismatches,
      walletMismatches,
      checkedAt: new Date().toISOString(),
    };
  }
}
