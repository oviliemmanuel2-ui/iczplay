import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { formatMoney } from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { WalletService } from '../wallet/wallet.service';
import { SportsService } from '../sports/sports.service';
import { SportsSyncService } from '../sports/sports-sync.service';
import { SettlementsService } from '../settlements/settlements.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../common/cache.service';
import { JwtAdminPayload } from '../common/guards/auth.guards';
import { serializeWallet } from '../common/crypto.util';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly walletService: WalletService,
    private readonly sportsService: SportsService,
    private readonly sportsSyncService: SportsSyncService,
    private readonly settlementsService: SettlementsService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
  ) {}

  async getOverview() {
    const [
      registeredCustomers,
      activeCustomers,
      betStats,
      depositAgg,
      withdrawalAgg,
      pendingSettlements,
      openRiskAlerts,
      pendingWithdrawals,
      pendingKyc,
      promoExpenseAgg,
      reconciliation,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.bet.aggregate({
        _sum: { stakeKobo: true, payoutKobo: true },
        _count: { id: true },
      }),
      this.prisma.deposit.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amountKobo: true },
        _count: { id: true },
      }),
      this.prisma.withdrawal.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { amountKobo: true },
        _count: { id: true },
      }),
      this.prisma.bet.count({ where: { status: { in: ['PENDING', 'PROCESSING'] } } }),
      this.prisma.riskAlert.count({ where: { status: 'OPEN' } }),
      this.prisma.withdrawal.count({ where: { status: 'PENDING' } }),
      this.prisma.userVerification.count({ where: { status: 'PENDING' } }),
      this.prisma.promotionClaim.aggregate({ _sum: { amountKobo: true } }),
      this.ledger.reconcile(),
    ]);

    const settledStakesAgg = await this.prisma.bet.aggregate({
      where: { status: { in: ['WON', 'LOST', 'VOID', 'CANCELLED'] } },
      _sum: { stakeKobo: true, payoutKobo: true },
    });

    const totalStakesKobo = Number(betStats._sum.stakeKobo ?? 0n);
    const totalPayoutsKobo = Number(betStats._sum.payoutKobo ?? 0n);
    const settledStakes = Number(settledStakesAgg._sum.stakeKobo ?? 0n);
    const settledPayouts = Number(settledStakesAgg._sum.payoutKobo ?? 0n);
    const grossGamingRevenueKobo = settledStakes - settledPayouts;
    const promoBonusCost = Number(promoExpenseAgg._sum.amountKobo ?? 0n);
    const netGamingRevenueKobo = grossGamingRevenueKobo - promoBonusCost;

    return {
      registeredCustomers,
      activeCustomers,
      totalBetsCount: betStats._count.id,
      totalStakesKobo,
      totalPayoutsKobo,
      totalDepositsCount: depositAgg._count.id,
      totalDepositsKobo: Number(depositAgg._sum.amountKobo ?? 0n),
      totalWithdrawalsCount: withdrawalAgg._count.id,
      totalWithdrawalsKobo: Number(withdrawalAgg._sum.amountKobo ?? 0n),
      grossGamingRevenueKobo,
      netGamingRevenueKobo,
      pendingSettlements,
      openRiskAlerts,
      pendingWithdrawals,
      pendingKyc,
      ledgerBalanced: reconciliation.isBalanced,
    };
  }

  // Customers
  async listCustomers(search?: string, status?: string) {
    const users = await this.prisma.user.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { fullName: { contains: search } },
                { email: { contains: search } },
                { phone: { contains: search } },
              ],
            }
          : {}),
      },
      include: {
        wallet: true,
        verifications: { orderBy: { createdAt: 'desc' }, take: 1 },
        _count: { select: { bets: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      phone: u.phone,
      fullName: u.fullName,
      status: u.status,
      emailVerified: u.emailVerified,
      phoneVerified: u.phoneVerified,
      kycStatus: u.verifications[0]?.status || 'UNVERIFIED',
      betsCount: u._count.bets,
      wallet: u.wallet ? serializeWallet(u.wallet) : null,
      createdAt: u.createdAt,
    }));
  }

  async getCustomerDetail(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        wallet: true,
        verifications: { orderBy: { createdAt: 'desc' } },
        bets: { orderBy: { createdAt: 'desc' }, take: 30 },
        deposits: { orderBy: { createdAt: 'desc' }, take: 20 },
        withdrawals: { orderBy: { createdAt: 'desc' }, take: 20 },
        rgLimit: true,
        selfExclusions: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) throw new NotFoundException('Customer not found');
    return {
      ...user,
      passwordHash: undefined,
      twoFactorSecret: undefined,
      wallet: user.wallet ? serializeWallet(user.wallet) : null,
      bets: user.bets.map((b) => ({
        ...b,
        stakeKobo: Number(b.stakeKobo),
        potentialPayoutKobo: Number(b.potentialPayoutKobo),
        payoutKobo: Number(b.payoutKobo),
      })),
      deposits: user.deposits.map((d) => ({ ...d, amountKobo: Number(d.amountKobo) })),
      withdrawals: user.withdrawals.map((w) => ({ ...w, amountKobo: Number(w.amountKobo) })),
    };
  }

  async updateCustomerStatus(
    id: string,
    status: string,
    reason: string,
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { status },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'CUSTOMER_STATUS_UPDATED',
      entityType: 'User',
      entityId: id,
      details: { status, reason },
      ipAddress: ip,
    });
    await this.notifications.create({
      userId: id,
      category: 'SECURITY',
      title: 'Account Status Updated',
      message: `Your account status has been set to ${status}. Reason: ${reason}`,
    });
    return { id: user.id, status: user.status };
  }

  // KYC
  async listKyc(status?: string) {
    return this.prisma.userVerification.findMany({
      where: status ? { status } : undefined,
      include: {
        user: { select: { id: true, email: true, fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async reviewKyc(
    id: string,
    decision: 'VERIFIED' | 'REJECTED',
    rejectionReason: string | undefined,
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const kyc = await this.prisma.userVerification.update({
      where: { id },
      data: {
        status: decision,
        rejectionReason: decision === 'REJECTED' ? rejectionReason || 'Document mismatch' : null,
        reviewedBy: admin.email,
        reviewedAt: new Date(),
      },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: `KYC_${decision}`,
      entityType: 'UserVerification',
      entityId: id,
      details: { userId: kyc.userId, rejectionReason },
      ipAddress: ip,
    });
    await this.notifications.create({
      userId: kyc.userId,
      category: 'KYC',
      title: `KYC ${decision === 'VERIFIED' ? 'Approved' : 'Rejected'}`,
      message:
        decision === 'VERIFIED'
          ? 'Your identity verification has been approved.'
          : `Your identity verification was rejected: ${rejectionReason || 'Please resubmit clear details.'}`,
    });
    return kyc;
  }

  // Sports & Events
  async createEvent(
    dto: {
      sportId: string;
      competitionId: string;
      homeTeamName: string;
      awayTeamName: string;
      startTime: string;
      homeOddsScaled?: number;
      drawOddsScaled?: number;
      awayOddsScaled?: number;
    },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const homeTeam = await this.prisma.team.upsert({
      where: { name: dto.homeTeamName.trim() },
      update: {},
      create: {
        name: dto.homeTeamName.trim(),
        shortName: dto.homeTeamName.trim().slice(0, 3).toUpperCase(),
      },
    });
    const awayTeam = await this.prisma.team.upsert({
      where: { name: dto.awayTeamName.trim() },
      update: {},
      create: {
        name: dto.awayTeamName.trim(),
        shortName: dto.awayTeamName.trim().slice(0, 3).toUpperCase(),
      },
    });

    const event = await this.prisma.event.create({
      data: {
        sportId: dto.sportId,
        competitionId: dto.competitionId,
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        startTime: new Date(dto.startTime),
        status: 'UPCOMING',
        isFeatured: true,
        markets: {
          create: [
            {
              type: '1X2',
              name: 'Match Result (1X2)',
              status: 'OPEN',
              isMain: true,
              selections: {
                create: [
                  { code: 'HOME', name: homeTeam.name, oddsScaled: dto.homeOddsScaled || 210, status: 'ACTIVE' },
                  { code: 'DRAW', name: 'Draw', oddsScaled: dto.drawOddsScaled || 320, status: 'ACTIVE' },
                  { code: 'AWAY', name: awayTeam.name, oddsScaled: dto.awayOddsScaled || 340, status: 'ACTIVE' },
                ],
              },
            },
            {
              type: 'OVER_UNDER',
              name: 'Total Goals (Over/Under 2.5)',
              line: '2.5',
              status: 'OPEN',
              isMain: true,
              selections: {
                create: [
                  { code: 'OVER', name: 'Over 2.5 Goals', oddsScaled: 185, status: 'ACTIVE' },
                  { code: 'UNDER', name: 'Under 2.5 Goals', oddsScaled: 195, status: 'ACTIVE' },
                ],
              },
            },
          ],
        },
      },
      include: { homeTeam: true, awayTeam: true, markets: { include: { selections: true } } },
    });

    this.cache.invalidatePrefix('events:');
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'EVENT_CREATED',
      entityType: 'Event',
      entityId: event.id,
      ipAddress: ip,
    });
    return event;
  }

  async updateEvent(
    id: string,
    dto: { status?: string; homeScore?: number; awayScore?: number; matchMinute?: number; period?: string },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const evt = await this.prisma.event.update({
      where: { id },
      data: {
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.homeScore !== undefined ? { homeScore: dto.homeScore } : {}),
        ...(dto.awayScore !== undefined ? { awayScore: dto.awayScore } : {}),
        ...(dto.matchMinute !== undefined ? { matchMinute: dto.matchMinute } : {}),
        ...(dto.period !== undefined ? { period: dto.period } : {}),
      },
    });
    this.cache.invalidatePrefix('events:');
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'EVENT_UPDATED',
      entityType: 'Event',
      entityId: id,
      details: dto,
      ipAddress: ip,
    });
    return evt;
  }

  async settleEvent(
    eventId: string,
    dto: {
      status: 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'ABANDONED';
      homeScore: number;
      awayScore: number;
      htHomeScore?: number;
      htAwayScore?: number;
      totalCorners?: number;
      totalCards?: number;
    },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const res = await this.settlementsService.settleEvent(eventId, dto, admin.email);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'EVENT_SETTLED',
      entityType: 'Event',
      entityId: eventId,
      details: { ...dto, settledBetsCount: res.settledBetsCount },
      ipAddress: ip,
    });
    return res;
  }

  async updateMarketStatus(marketId: string, status: string, admin: JwtAdminPayload, ip?: string) {
    const res = await this.sportsService.setMarketStatus(marketId, status);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'MARKET_STATUS_UPDATED',
      entityType: 'Market',
      entityId: marketId,
      details: { status },
      ipAddress: ip,
    });
    return res;
  }

  async updateSelectionOdds(selectionId: string, oddsScaled: number, admin: JwtAdminPayload, ip?: string) {
    const res = await this.sportsService.updateSelectionOdds(selectionId, oddsScaled, `Admin ${admin.email}`);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'ODDS_UPDATED',
      entityType: 'Selection',
      entityId: selectionId,
      details: { oddsScaled },
      ipAddress: ip,
    });
    return res;
  }

  // Bets
  async listBets(status?: string) {
    const bets = await this.prisma.bet.findMany({
      where: status ? { status } : undefined,
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        selections: true,
        settlement: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return bets.map((b) => ({
      ...b,
      stakeKobo: Number(b.stakeKobo),
      potentialPayoutKobo: Number(b.potentialPayoutKobo),
      payoutKobo: Number(b.payoutKobo),
      settlement: b.settlement
        ? { ...b.settlement, payoutKobo: Number(b.settlement.payoutKobo) }
        : null,
    }));
  }

  // Finance
  async listDeposits() {
    const deps = await this.prisma.deposit.findMany({
      include: { user: { select: { email: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return deps.map((d) => ({ ...d, amountKobo: Number(d.amountKobo) }));
  }

  async listWithdrawals(status?: string) {
    const wdrs = await this.prisma.withdrawal.findMany({
      where: status ? { status } : undefined,
      include: { user: { select: { email: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return wdrs.map((w) => ({ ...w, amountKobo: Number(w.amountKobo) }));
  }

  async approveWithdrawal(id: string, admin: JwtAdminPayload, ip?: string) {
    const w = await this.prisma.withdrawal.findUnique({ where: { id } });
    if (!w) throw new NotFoundException('Withdrawal not found');
    if (w.status !== 'PENDING') {
      throw new BadRequestException(`Cannot approve withdrawal in status ${w.status}`);
    }

    const { updated, wallet } = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.withdrawal.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: 'PROCESSING' },
      });
      if (claimed.count === 0) {
        throw new BadRequestException('Withdrawal has already been processed');
      }

      const { ledgerTx, wallet: updatedWallet } = await this.walletService.finalizeWithdrawal(tx, {
        userId: w.userId,
        amountKobo: w.amountKobo,
        reference: w.reference,
      });

      const upd = await tx.withdrawal.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          finalizeTxId: ledgerTx.id,
          reviewedBy: admin.email,
          reviewedAt: new Date(),
        },
      });
      return { updated: upd, wallet: updatedWallet };
    });

    this.walletService.emitWalletUpdate(w.userId, wallet);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'WITHDRAWAL_APPROVED',
      entityType: 'Withdrawal',
      entityId: id,
      details: { reference: w.reference, amountKobo: Number(w.amountKobo) },
      ipAddress: ip,
    });
    await this.notifications.create({
      userId: w.userId,
      category: 'WITHDRAWAL',
      title: 'Demo Withdrawal Approved',
      message: `Your withdrawal ${w.reference} (${formatMoney(w.amountKobo, w.currency)}) has been finalized.`,
    });

    return { ...updated, amountKobo: Number(updated.amountKobo), wallet };
  }

  async rejectWithdrawal(id: string, reason: string, admin: JwtAdminPayload, ip?: string) {
    const w = await this.prisma.withdrawal.findUnique({ where: { id } });
    if (!w) throw new NotFoundException('Withdrawal not found');
    if (w.status !== 'PENDING') {
      throw new BadRequestException(`Cannot reject withdrawal in status ${w.status}`);
    }

    const { updated, wallet } = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.withdrawal.updateMany({
        where: { id, status: 'PENDING' },
        data: { status: 'PROCESSING' },
      });
      if (claimed.count === 0) {
        throw new BadRequestException('Withdrawal has already been processed');
      }

      const { ledgerTx, wallet: updatedWallet } = await this.walletService.reverseWithdrawal(tx, {
        userId: w.userId,
        amountKobo: w.amountKobo,
        reference: w.reference,
        reason,
      });

      const upd = await tx.withdrawal.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectionReason: reason,
          finalizeTxId: ledgerTx.id,
          reviewedBy: admin.email,
          reviewedAt: new Date(),
        },
      });
      return { updated: upd, wallet: updatedWallet };
    });

    this.walletService.emitWalletUpdate(w.userId, wallet);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'WITHDRAWAL_REJECTED',
      entityType: 'Withdrawal',
      entityId: id,
      details: { reference: w.reference, reason },
      ipAddress: ip,
    });
    await this.notifications.create({
      userId: w.userId,
      category: 'WITHDRAWAL',
      title: 'Withdrawal Rejected & Refunded',
      message: `Your withdrawal ${w.reference} was rejected (${reason}). Reserved funds have been returned to your available balance.`,
    });

    return { ...updated, amountKobo: Number(updated.amountKobo), wallet };
  }

  async getLedgerTransactions() {
    const txs = await this.prisma.ledgerTransaction.findMany({
      include: {
        entries: {
          include: { account: { select: { code: true, name: true, accountType: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return txs.map((t) => ({
      ...t,
      entries: t.entries.map((e) => ({
        ...e,
        amountKobo: Number(e.amountKobo),
      })),
    }));
  }

  // Risk
  async listRiskAlerts(status?: string) {
    return this.prisma.riskAlert.findMany({
      where: status ? { status } : undefined,
      include: { user: { select: { email: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async resolveRiskAlert(
    id: string,
    status: string,
    resolution: string,
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const alert = await this.prisma.riskAlert.update({
      where: { id },
      data: { status, resolution, resolvedBy: admin.email },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'RISK_ALERT_UPDATED',
      entityType: 'RiskAlert',
      entityId: id,
      details: { status, resolution },
      ipAddress: ip,
    });
    return alert;
  }

  // Promotions
  async listAllPromotions() {
    const promos = await this.prisma.promotion.findMany({
      include: { _count: { select: { claims: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return promos.map((p) => ({
      ...p,
      bonusAmountKobo: Number(p.bonusAmountKobo),
      minDepositKobo: Number(p.minDepositKobo),
    }));
  }

  async createPromotion(
    dto: {
      code: string;
      title: string;
      description: string;
      type: string;
      bonusAmountKobo: number;
      minDepositKobo?: number;
      endsAt: string;
      terms: string;
    },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const promo = await this.prisma.promotion.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        title: dto.title.trim(),
        description: dto.description.trim(),
        type: dto.type,
        bonusAmountKobo: BigInt(Math.round(dto.bonusAmountKobo)),
        minDepositKobo: BigInt(Math.round(dto.minDepositKobo || 0)),
        endsAt: new Date(dto.endsAt),
        terms: dto.terms,
      },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'PROMOTION_CREATED',
      entityType: 'Promotion',
      entityId: promo.id,
      ipAddress: ip,
    });
    return {
      ...promo,
      bonusAmountKobo: Number(promo.bonusAmountKobo),
      minDepositKobo: Number(promo.minDepositKobo),
    };
  }

  async togglePromotion(id: string, isActive: boolean, admin: JwtAdminPayload) {
    const p = await this.prisma.promotion.update({ where: { id }, data: { isActive } });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'PROMOTION_TOGGLED',
      entityType: 'Promotion',
      entityId: id,
      details: { isActive },
    });
    return { ...p, bonusAmountKobo: Number(p.bonusAmountKobo), minDepositKobo: Number(p.minDepositKobo) };
  }

  // Support
  async listSupportTickets(status?: string) {
    return this.prisma.supportTicket.findMany({
      where: status ? { status } : undefined,
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  async replySupportTicket(ticketId: string, body: string, status: string | undefined, admin: JwtAdminPayload) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const msg = await this.prisma.supportMessage.create({
      data: {
        ticketId,
        senderType: 'ADMIN',
        senderId: admin.sub,
        senderName: admin.email,
        body: body.trim(),
      },
    });
    await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: { status: status || 'IN_PROGRESS', assignedTo: admin.email },
    });
    await this.notifications.create({
      userId: ticket.userId,
      category: 'SUPPORT',
      title: `Support Reply: ${ticket.reference}`,
      message: `Our team replied to your ticket "${ticket.subject}".`,
    });
    return msg;
  }

  // Team & RBAC
  async listRoles() {
    return this.prisma.adminRole.findMany({
      include: { permissions: { include: { permission: true } } },
    });
  }

  async listEmployees() {
    return this.prisma.adminUser.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        role: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createEmployee(
    dto: { email: string; fullName: string; password: string; roleCode: string },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const role = await this.prisma.adminRole.findUnique({ where: { code: dto.roleCode } });
    if (!role) throw new BadRequestException('Invalid roleCode');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const emp = await this.prisma.adminUser.create({
      data: {
        email: dto.email.trim().toLowerCase(),
        fullName: dto.fullName.trim(),
        passwordHash,
        roleId: role.id,
      },
      select: { id: true, email: true, fullName: true, isActive: true, role: true },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'EMPLOYEE_CREATED',
      entityType: 'AdminUser',
      entityId: emp.id,
      details: { email: emp.email, roleCode: dto.roleCode },
      ipAddress: ip,
    });
    return emp;
  }

  // Audit & Settings
  async listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
    });
  }

  async getSettings() {
    return this.prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async updateSetting(key: string, value: string, admin: JwtAdminPayload, ip?: string) {
    const setting = await this.prisma.systemSetting.upsert({
      where: { key },
      update: { value, updatedBy: admin.email },
      create: { key, value, updatedBy: admin.email },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: key,
      details: { value },
      ipAddress: ip,
    });
    return setting;
  }

  // International Countries, Currencies & Sports Provider Monitoring
  async listCountries() {
    return this.prisma.country.findMany({
      orderBy: [{ region: 'asc' }, { name: 'asc' }],
    });
  }

  async updateCountry(
    isoCode: string,
    dto: {
      bettingStatus?: string;
      realMoneyAllowed?: boolean;
      isActive?: boolean;
      minAge?: number;
      defaultCurrency?: string;
      regulatoryNote?: string;
    },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const code = isoCode.trim().toUpperCase();
    const updated = await this.prisma.country.update({
      where: { isoCode: code },
      data: {
        ...(dto.bettingStatus !== undefined ? { bettingStatus: dto.bettingStatus } : {}),
        ...(dto.realMoneyAllowed !== undefined ? { realMoneyAllowed: dto.realMoneyAllowed } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.minAge !== undefined ? { minAge: dto.minAge } : {}),
        ...(dto.defaultCurrency !== undefined ? { defaultCurrency: dto.defaultCurrency } : {}),
        ...(dto.regulatoryNote !== undefined ? { regulatoryNote: dto.regulatoryNote } : {}),
      },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'COUNTRY_UPDATED',
      entityType: 'Country',
      entityId: code,
      details: dto,
      ipAddress: ip,
    });
    return updated;
  }

  async listCurrencies() {
    const items = await this.prisma.currency.findMany({ orderBy: { code: 'asc' } });
    return items.map((c) => ({
      ...c,
      rateToUsdScaled6: Number(c.rateToUsdScaled6),
      minStakeMinor: Number(c.minStakeMinor),
      maxStakeMinor: Number(c.maxStakeMinor),
      maxPayoutMinor: Number(c.maxPayoutMinor),
      minDepositMinor: Number(c.minDepositMinor),
      maxWithdrawalMinor: Number(c.maxWithdrawalMinor),
    }));
  }

  async updateCurrency(
    code: string,
    dto: {
      isActive?: boolean;
      rateToUsdScaled6?: number;
      minStakeMinor?: number;
      maxStakeMinor?: number;
      maxPayoutMinor?: number;
      minDepositMinor?: number;
      maxWithdrawalMinor?: number;
    },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const curCode = code.trim().toUpperCase();
    const updated = await this.prisma.currency.update({
      where: { code: curCode },
      data: {
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.rateToUsdScaled6 !== undefined
          ? { rateToUsdScaled6: BigInt(Math.round(dto.rateToUsdScaled6)), rateUpdatedAt: new Date() }
          : {}),
        ...(dto.minStakeMinor !== undefined ? { minStakeMinor: BigInt(Math.round(dto.minStakeMinor)) } : {}),
        ...(dto.maxStakeMinor !== undefined ? { maxStakeMinor: BigInt(Math.round(dto.maxStakeMinor)) } : {}),
        ...(dto.maxPayoutMinor !== undefined ? { maxPayoutMinor: BigInt(Math.round(dto.maxPayoutMinor)) } : {}),
        ...(dto.minDepositMinor !== undefined ? { minDepositMinor: BigInt(Math.round(dto.minDepositMinor)) } : {}),
        ...(dto.maxWithdrawalMinor !== undefined
          ? { maxWithdrawalMinor: BigInt(Math.round(dto.maxWithdrawalMinor)) }
          : {}),
      },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'CURRENCY_UPDATED',
      entityType: 'Currency',
      entityId: curCode,
      details: dto,
      ipAddress: ip,
    });
    return {
      ...updated,
      rateToUsdScaled6: Number(updated.rateToUsdScaled6),
      minStakeMinor: Number(updated.minStakeMinor),
      maxStakeMinor: Number(updated.maxStakeMinor),
      maxPayoutMinor: Number(updated.maxPayoutMinor),
      minDepositMinor: Number(updated.minDepositMinor),
      maxWithdrawalMinor: Number(updated.maxWithdrawalMinor),
    };
  }

  async getProvidersStatus() {
    return this.sportsSyncService.getProvidersSummary();
  }

  async getProvidersMatrix() {
    return this.sportsSyncService.getProviderEvaluationMatrix();
  }

  async getRawProviderPayload(eventId: string) {
    return this.sportsSyncService.getRawProviderPayload(eventId);
  }

  async suspendEventMarkets(
    eventId: string,
    reason: string | undefined,
    providerCode: string | undefined,
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const result = await this.sportsSyncService.suspendEventMarkets(
      eventId,
      reason || 'Manual operator suspension',
      providerCode,
    );
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'EVENT_MARKETS_SUSPENDED',
      entityType: 'Event',
      entityId: eventId,
      details: { providerCode, ...result },
      ipAddress: ip,
    });
    return result;
  }

  async reopenEventMarkets(
    eventId: string,
    providerCode: string | undefined,
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const result = await this.sportsSyncService.reopenEventMarkets(eventId, providerCode);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'EVENT_MARKETS_REOPENED',
      entityType: 'Event',
      entityId: eventId,
      details: { providerCode, ...result },
      ipAddress: ip,
    });
    return result;
  }

  async checkProvidersHealth() {
    return this.sportsSyncService.checkProvidersHealth();
  }

  async triggerProviderSync(sportSlug: string | undefined, admin: JwtAdminPayload, ip?: string) {
    const results = await this.sportsSyncService.syncAllProviders(sportSlug);
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'SPORTS_PROVIDER_SYNC',
      entityType: 'SportsDataSource',
      entityId: sportSlug || 'ALL',
      details: { results },
      ipAddress: ip,
    });
    return { syncedAt: new Date().toISOString(), results };
  }

  async listMarketConfigs() {
    return this.sportsService.listMarketConfigs();
  }

  async updateMarketConfig(
    marketType: string,
    dto: {
      isEnabled?: boolean;
      allowPreMatch?: boolean;
      allowLive?: boolean;
      allowBetBuilder?: boolean;
      allowCashOut?: boolean;
      category?: string;
      label?: string;
      displayOrder?: number;
    },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const normalizedType = marketType.trim().toUpperCase();
    const fallback = (await this.sportsService.listMarketConfigs()).find(
      (m) => m.marketType === normalizedType,
    );
    const updated = await this.prisma.marketTemplateConfig.upsert({
      where: { marketType: normalizedType },
      update: {
        ...(dto.isEnabled !== undefined ? { isEnabled: dto.isEnabled } : {}),
        ...(dto.allowPreMatch !== undefined ? { allowPreMatch: dto.allowPreMatch } : {}),
        ...(dto.allowLive !== undefined ? { allowLive: dto.allowLive } : {}),
        ...(dto.allowBetBuilder !== undefined ? { allowBetBuilder: dto.allowBetBuilder } : {}),
        ...(dto.allowCashOut !== undefined ? { allowCashOut: dto.allowCashOut } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.label !== undefined ? { label: dto.label } : {}),
        ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
      },
      create: {
        marketType: normalizedType,
        label: dto.label || fallback?.label || normalizedType,
        category: dto.category || fallback?.category || 'SPECIALS',
        sportSlugsJson: JSON.stringify(fallback?.sportSlugs || ['football']),
        isEnabled: dto.isEnabled ?? true,
        allowPreMatch: dto.allowPreMatch ?? true,
        allowLive: dto.allowLive ?? true,
        allowBetBuilder: dto.allowBetBuilder ?? false,
        allowCashOut: dto.allowCashOut ?? true,
        displayOrder: dto.displayOrder ?? fallback?.displayOrder ?? 100,
      },
    });
    this.cache.invalidatePrefix('market-configs:');
    this.cache.invalidatePrefix('events:');
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'MARKET_CONFIG_UPDATED',
      entityType: 'MarketTemplateConfig',
      entityId: normalizedType,
      details: dto,
      ipAddress: ip,
    });
    return updated;
  }

  async getMarketCompleteness(sportSlug?: string) {
    return this.sportsSyncService.getMarketCompletenessReport(sportSlug);
  }

  async getEventMarketDiagnostics(eventId: string) {
    return this.sportsSyncService.getEventMarketDiagnostics(eventId);
  }

  async listProviderMarketMappings() {
    return this.prisma.providerMarketMapping.findMany({
      orderBy: [{ lastSeenAt: 'desc' }, { providerCode: 'asc' }],
      take: 250,
    });
  }

  async updateProviderMarketMapping(
    id: string,
    dto: { iczMarketType?: string; category?: string; isEnabled?: boolean; settlementRule?: string },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const existing = await this.prisma.providerMarketMapping.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Provider market mapping not found');
    const updated = await this.prisma.providerMarketMapping.update({
      where: { id },
      data: {
        ...(dto.iczMarketType !== undefined ? { iczMarketType: dto.iczMarketType } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.isEnabled !== undefined ? { isEnabled: dto.isEnabled } : {}),
        ...(dto.settlementRule !== undefined ? { settlementRule: dto.settlementRule } : {}),
      },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'PROVIDER_MARKET_MAPPING_UPDATED',
      entityType: 'ProviderMarketMapping',
      entityId: id,
      details: dto,
      ipAddress: ip,
    });
    return updated;
  }

  async getCasinoOverview() {
    const [providers, gamesCount, sessionsCount, transactionsCount] = await Promise.all([
      this.prisma.casinoProvider.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.casinoGame.count(),
      this.prisma.casinoSession.count(),
      this.prisma.casinoTransaction.count(),
    ]);
    return {
      providers,
      gamesCount,
      sessionsCount,
      transactionsCount,
    };
  }

  async updateCasinoProvider(
    id: string,
    dto: { isLicensed?: boolean; isActive?: boolean; status?: string; apiBaseUrl?: string },
    admin: JwtAdminPayload,
    ip?: string,
  ) {
    const existing = await this.prisma.casinoProvider.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Casino provider not found');
    const updated = await this.prisma.casinoProvider.update({
      where: { id },
      data: {
        ...(dto.isLicensed !== undefined ? { isLicensed: dto.isLicensed } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.apiBaseUrl !== undefined ? { apiBaseUrl: dto.apiBaseUrl } : {}),
      },
    });
    await this.audit.log({
      actorType: 'ADMIN',
      actorId: admin.sub,
      actorEmail: admin.email,
      action: 'CASINO_PROVIDER_UPDATED',
      entityType: 'CasinoProvider',
      entityId: id,
      details: dto,
      ipAddress: ip,
    });
    return updated;
  }
}
