import * as path from 'path';
import { execFileSync } from 'child_process';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import * as bcrypt from 'bcryptjs';

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ||
  (process.env.DATABASE_URL?.startsWith('mysql://') ? process.env.DATABASE_URL : '');

if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
}
process.env.NODE_ENV = 'test';
process.env.DEMO_MODE = 'true';
process.env.REAL_MONEY_ENABLED = 'false';
process.env.LIVE_SIMULATION_ENABLED = 'false';
process.env.WEBHOOK_SECRET = 'e2e-webhook-secret';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { signWebhookPayload } from '../src/common/crypto.util';

const ICZPLAY_TABLES_IN_RESET_ORDER = [
  'SettlementAdjustment',
  'Settlement',
  'BetStatusHistory',
  'BetSelection',
  'BetSlipItem',
  'BetSlip',
  'Bet',
  'LedgerEntry',
  'LedgerTransaction',
  'LedgerAccount',
  'PaymentWebhook',
  'Deposit',
  'Withdrawal',
  'PaymentProvider',
  'OddsHistory',
  'Selection',
  'Market',
  'Event',
  'Team',
  'Competition',
  'Sport',
  'SportsDataSource',
  'PromotionClaim',
  'Promotion',
  'Referral',
  'Notification',
  'SupportMessage',
  'SupportTicket',
  'ResponsibleGamblingLimit',
  'SelfExclusion',
  'RiskAlert',
  'BankAccount',
  'UserSecurityEvent',
  'UserDevice',
  'UserSession',
  'UserVerification',
  'UserProfile',
  'User',
  'AdminRolePermission',
  'AdminUser',
  'AdminPermission',
  'AdminRole',
  'AuditLog',
  'SystemSetting',
];

jest.setTimeout(30000);

describe('ICZPLAY Full End-to-End Platform Workflows (API + Ledger + Betting + Admin)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let customerToken: string;
  let customerId: string;
  let adminToken: string;
  let bankAccountId: string;
  let event1Id: string;
  let event2Id: string;
  let sel1HomeId: string;
  let sel1MarketId: string;
  let sel2OverId: string;
  let sel2MarketId: string;
  let sel3AwayId: string;
  let sel3MarketId: string;
  let event3Id: string;

  beforeAll(async () => {
    if (!testDatabaseUrl || !testDatabaseUrl.startsWith('mysql://')) {
      throw new Error(
        'E2E tests require a dedicated MySQL database URL via TEST_DATABASE_URL (or mysql:// DATABASE_URL).',
      );
    }

    const parsedUrl = new URL(testDatabaseUrl);
    const dbName = parsedUrl.pathname.replace(/^\//, '').toLowerCase();
    if (!/(test|dev|local)/.test(dbName) && process.env.ALLOW_E2E_DB_RESET !== 'true') {
      throw new Error(
        `Refusing to reset non-test database "${dbName}". Use a test/dev MySQL database or set ALLOW_E2E_DB_RESET=true.`,
      );
    }

    const apiDir = path.resolve(__dirname, '..');
    const prismaCliPath = require.resolve('prisma/build/index.js', { paths: [apiDir] });
    execFileSync(
      process.execPath,
      [prismaCliPath, 'migrate', 'deploy', '--schema=prisma/schema.prisma'],
      {
        cwd: apiDir,
        env: { ...process.env, DATABASE_URL: testDatabaseUrl },
        stdio: 'pipe',
      },
    );

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0');
    try {
      for (const table of ICZPLAY_TABLES_IN_RESET_ORDER) {
        await prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${table}\``);
      }
    } finally {
      await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1');
    }

    // Seed minimal operational baseline for E2E test
    await prisma.systemSetting.createMany({
      data: [
        { key: 'DEMO_MODE', value: 'true' },
        { key: 'REAL_MONEY_ENABLED', value: 'false' },
        { key: 'MIN_STAKE_KOBO', value: '10000' },
        { key: 'MAX_STAKE_KOBO', value: '500000000' },
        { key: 'MAX_PAYOUT_KOBO', value: '5000000000' },
        { key: 'MAX_WITHDRAWAL_KOBO', value: '200000000' },
        { key: 'MIN_DEPOSIT_KOBO', value: '50000' },
      ],
    });

    await prisma.ledgerAccount.createMany({
      data: [
        { code: 'SYS_DEMO_CASH_CLEARING', name: 'Clearing', accountType: 'ASSET' },
        { code: 'SYS_BETTING_POOL', name: 'Pool', accountType: 'LIABILITY' },
        { code: 'SYS_HOUSE_REVENUE', name: 'Revenue', accountType: 'REVENUE' },
        { code: 'SYS_PROMO_EXPENSE', name: 'Promo', accountType: 'EXPENSE' },
      ],
    });

    await prisma.paymentProvider.create({
      data: { code: 'DEMO_GATEWAY', name: 'Demo GW', isDemo: true, isActive: true },
    });

    const role = await prisma.adminRole.create({
      data: { code: 'SUPER_ADMIN', name: 'Super Admin', description: 'All' },
    });
    const adminHash = await bcrypt.hash('AdminTest123!', 10);
    await prisma.adminUser.create({
      data: {
        email: 'super@iczplay.com',
        fullName: 'Super Admin',
        passwordHash: adminHash,
        roleId: role.id,
      },
    });

    const sport = await prisma.sport.create({
      data: { slug: 'football', name: 'Football', displayOrder: 1 },
    });
    const comp = await prisma.competition.create({
      data: { slug: 'epl', sportId: sport.id, name: 'Premier League', country: 'England' },
    });
    const t1 = await prisma.team.create({ data: { name: 'Arsenal', shortName: 'ARS' } });
    const t2 = await prisma.team.create({ data: { name: 'Chelsea', shortName: 'CHE' } });
    const t3 = await prisma.team.create({ data: { name: 'Barcelona', shortName: 'BAR' } });
    const t4 = await prisma.team.create({ data: { name: 'Bayern', shortName: 'BAY' } });
    const t5 = await prisma.team.create({ data: { name: 'Enyimba', shortName: 'ENY' } });
    const t6 = await prisma.team.create({ data: { name: 'Remo', shortName: 'REM' } });

    const evt1 = await prisma.event.create({
      data: {
        sportId: sport.id,
        competitionId: comp.id,
        homeTeamId: t1.id,
        awayTeamId: t2.id,
        startTime: new Date(Date.now() + 3600000),
        status: 'UPCOMING',
        markets: {
          create: {
            type: '1X2',
            name: 'Match Result (1X2)',
            isMain: true,
            selections: {
              create: [
                { code: 'HOME', name: 'Arsenal', oddsScaled: 180 },
                { code: 'DRAW', name: 'Draw', oddsScaled: 340 },
                { code: 'AWAY', name: 'Chelsea', oddsScaled: 420 },
              ],
            },
          },
        },
      },
      include: { markets: { include: { selections: true } } },
    });
    event1Id = evt1.id;
    sel1MarketId = evt1.markets[0].id;
    sel1HomeId = evt1.markets[0].selections.find((s) => s.code === 'HOME')!.id;

    const evt2 = await prisma.event.create({
      data: {
        sportId: sport.id,
        competitionId: comp.id,
        homeTeamId: t3.id,
        awayTeamId: t4.id,
        startTime: new Date(Date.now() + 7200000),
        status: 'UPCOMING',
        markets: {
          create: {
            type: 'OVER_UNDER',
            name: 'Over/Under 2.5',
            line: '2.5',
            isMain: true,
            selections: {
              create: [
                { code: 'OVER', name: 'Over 2.5', oddsScaled: 200 },
                { code: 'UNDER', name: 'Under 2.5', oddsScaled: 180 },
              ],
            },
          },
        },
      },
      include: { markets: { include: { selections: true } } },
    });
    event2Id = evt2.id;
    sel2MarketId = evt2.markets[0].id;
    sel2OverId = evt2.markets[0].selections.find((s) => s.code === 'OVER')!.id;

    const evt3 = await prisma.event.create({
      data: {
        sportId: sport.id,
        competitionId: comp.id,
        homeTeamId: t5.id,
        awayTeamId: t6.id,
        startTime: new Date(Date.now() + 9200000),
        status: 'UPCOMING',
        markets: {
          create: {
            type: '1X2',
            name: 'Match Result (1X2)',
            isMain: true,
            selections: {
              create: [
                { code: 'HOME', name: 'Enyimba', oddsScaled: 190 },
                { code: 'AWAY', name: 'Remo', oddsScaled: 350 },
              ],
            },
          },
        },
      },
      include: { markets: { include: { selections: true } } },
    });
    event3Id = evt3.id;
    sel3MarketId = evt3.markets[0].id;
    sel3AwayId = evt3.markets[0].selections.find((s) => s.code === 'AWAY')!.id;
  }, 30000);

  afterAll(async () => {
    if (app) await app.close();
  }, 15000);

  test('1. Enforces 18+ age restriction and registers adult customer', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Minor User',
        email: 'minor@test.com',
        phone: '+2348099990001',
        dateOfBirth: new Date(Date.now() - 16 * 365 * 86400 * 1000).toISOString().slice(0, 10),
        password: 'Password123!',
      })
      .expect(400);

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Emeka Obi',
        email: 'emeka@test.com',
        phone: '+2348099990002',
        dateOfBirth: '1994-03-10',
        password: 'Password123!',
      })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    customerToken = res.body.accessToken;
    customerId = res.body.user.id;
  });

  test('2. Admin login + KYC submission & approval', async () => {
    const admRes = await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({ email: 'super@iczplay.com', password: 'AdminTest123!' })
      .expect(201);
    adminToken = admRes.body.accessToken;

    const kycRes = await request(app.getHttpServer())
      .post('/api/v1/kyc')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        documentType: 'NIN',
        documentNumber: '98765432101',
        fullNameOnDoc: 'Emeka Obi',
        dateOfBirth: '1994-03-10',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/kyc/${kycRes.body.id}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'VERIFIED' })
      .expect(201);
  });

  test('3. Demo deposit blocks real-money mode, validates HMAC webhook, and prevents duplicate credit', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/deposits/initiate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ amountKobo: 1000000, realMoneyRequested: true })
      .expect(403);

    const initRes = await request(app.getHttpServer())
      .post('/api/v1/deposits/initiate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ amountKobo: 1000000, method: 'DEMO_INSTANT' })
      .expect(201);

    const payload = initRes.body.demoCheckout.webhookPayload;

    // Tampered signature must fail
    await request(app.getHttpServer())
      .post('/api/v1/deposits/webhook/DEMO_GATEWAY')
      .set('x-iczplay-signature', 'bad-signature')
      .send(payload)
      .expect(401);

    const validSig = signWebhookPayload(JSON.stringify(payload), process.env.WEBHOOK_SECRET!);

    // First valid webhook credits ₦10,000
    const wh1 = await request(app.getHttpServer())
      .post('/api/v1/deposits/webhook/DEMO_GATEWAY')
      .set('x-iczplay-signature', validSig)
      .send(payload)
      .expect(201);
    expect(wh1.body.idempotentReplay).toBe(false);
    expect(wh1.body.wallet.availableBalanceKobo).toBe(1000000);

    // Duplicate webhook replay must NOT double credit
    const wh2 = await request(app.getHttpServer())
      .post('/api/v1/deposits/webhook/DEMO_GATEWAY')
      .set('x-iczplay-signature', validSig)
      .send(payload)
      .expect(201);
    expect(wh2.body.idempotentReplay).toBe(true);

    const walletRes = await request(app.getHttpServer())
      .get('/api/v1/wallet')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(walletRes.body.availableBalanceKobo).toBe(1000000);
  });

  test('4. Betting Engine: idempotency, stale odds rejection, suspended market rejection, and accumulator placement', async () => {
    // Stale odds rejected with 409
    await request(app.getHttpServer())
      .post('/api/v1/bets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        idempotencyKey: 'bet-stale-1',
        stakeKobo: 100000,
        selections: [{ eventId: event1Id, marketId: sel1MarketId, selectionId: sel1HomeId, expectedOddsScaled: 999 }],
      })
      .expect(409);

    // Place 2-leg accumulator (1.80 x 2.00 = 3.60) with ₦1,000 (100,000 kobo) -> ₦3,600 potential
    const accaPayload = {
      idempotencyKey: 'bet-acca-001',
      stakeKobo: 100000,
      betType: 'ACCUMULATOR',
      selections: [
        { eventId: event1Id, marketId: sel1MarketId, selectionId: sel1HomeId, expectedOddsScaled: 180 },
        { eventId: event2Id, marketId: sel2MarketId, selectionId: sel2OverId, expectedOddsScaled: 200 },
      ],
    };

    const bet1 = await request(app.getHttpServer())
      .post('/api/v1/bets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(accaPayload)
      .expect(201);
    expect(bet1.body.bet.combinedOddsScaled).toBe(360);
    expect(bet1.body.bet.potentialPayoutKobo).toBe(360000);
    expect(bet1.body.wallet.availableBalanceKobo).toBe(900000);
    expect(bet1.body.wallet.reservedBalanceKobo).toBe(100000);

    // Duplicate click with same idempotencyKey returns original bet without second debit
    const bet1Replay = await request(app.getHttpServer())
      .post('/api/v1/bets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(accaPayload)
      .expect(201);
    expect(bet1Replay.body.idempotentReplay).toBe(true);

    // Place single losing bet on event3 (₦500 = 50,000 kobo)
    const bet2 = await request(app.getHttpServer())
      .post('/api/v1/bets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        idempotencyKey: 'bet-single-002',
        stakeKobo: 50000,
        selections: [{ eventId: event3Id, marketId: sel3MarketId, selectionId: sel3AwayId, expectedOddsScaled: 350 }],
      })
      .expect(201);
    expect(bet2.body.wallet.availableBalanceKobo).toBe(850000);
    expect(bet2.body.wallet.reservedBalanceKobo).toBe(150000);

    // Suspend market 3 and verify bet placement fails
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/markets/${sel3MarketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/bets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        idempotencyKey: 'bet-suspended-3',
        stakeKobo: 50000,
        selections: [{ eventId: event3Id, marketId: sel3MarketId, selectionId: sel3AwayId }],
      })
      .expect(400);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/markets/${sel3MarketId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'OPEN' })
      .expect(200);
  });

  test('5. Automatic Settlement Engine & Admin Override Adjustment', async () => {
    // Settle event1: Arsenal 2 - 1 Chelsea (Home win -> leg 1 WON)
    const s1 = await request(app.getHttpServer())
      .post(`/api/v1/admin/events/${event1Id}/settle`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'FINISHED', homeScore: 2, awayScore: 1 })
      .expect(201);
    expect(s1.body.settledBetsCount).toBe(0); // Accumulator still waiting for event2

    // Settle event2: Barcelona 3 - 1 Bayern (Over 2.5 -> leg 2 WON -> Acca WON ₦3,600!)
    const s2 = await request(app.getHttpServer())
      .post(`/api/v1/admin/events/${event2Id}/settle`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'FINISHED', homeScore: 3, awayScore: 1 })
      .expect(201);
    expect(s2.body.settledBetsCount).toBe(1);
    expect(s2.body.settledBets[0].outcome).toBe('WON');
    expect(s2.body.settledBets[0].payoutKobo).toBe(360000);

    // Duplicate settlement on event2 yields 0 settled bets
    const s2Dup = await request(app.getHttpServer())
      .post(`/api/v1/admin/events/${event2Id}/settle`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'FINISHED', homeScore: 3, awayScore: 1 })
      .expect(201);
    expect(s2Dup.body.settledBetsCount).toBe(0);

    // Settle event3: Enyimba 2 - 0 Remo (Away bet LOST)
    const s3 = await request(app.getHttpServer())
      .post(`/api/v1/admin/events/${event3Id}/settle`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'FINISHED', homeScore: 2, awayScore: 0 })
      .expect(201);
    expect(s3.body.settledBets[0].outcome).toBe('LOST');
    const lostBetId = s3.body.settledBets[0].betId;

    // Admin overrides lost bet to VOID (refunds 50,000 kobo via compensating ledger entry)
    await request(app.getHttpServer())
      .post(`/api/v1/admin/settlements/${lostBetId}/adjust`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newOutcome: 'VOID', reason: 'Official review match abandoned' })
      .expect(201);

    // Expected available: 850,000 + 360,000 (win) + 50,000 (void refund) = 1,260,000 kobo (₦12,600)
    const walletRes = await request(app.getHttpServer())
      .get('/api/v1/wallet')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    expect(walletRes.body.availableBalanceKobo).toBe(1260000);
    expect(walletRes.body.reservedBalanceKobo).toBe(0);
  });

  test('6. Withdrawal Reserve, Reject Reversal, Approve Finalization & Ledger Reconciliation', async () => {
    const bankRes = await request(app.getHttpServer())
      .post('/api/v1/wallet/bank-accounts')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        bankName: 'Access Bank',
        bankCode: '044',
        accountNumber: '0011223344',
        accountName: 'EMEKA OBI',
      })
      .expect(201);
    bankAccountId = bankRes.body.id;

    // Request ₦2,000 withdrawal (200,000 kobo)
    const w1 = await request(app.getHttpServer())
      .post('/api/v1/withdrawals')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ amountKobo: 200000, bankAccountId })
      .expect(201);
    expect(w1.body.wallet.availableBalanceKobo).toBe(1060000);
    expect(w1.body.wallet.reservedBalanceKobo).toBe(200000);

    // Reject withdrawal -> funds returned to available
    const rej = await request(app.getHttpServer())
      .post(`/api/v1/admin/withdrawals/${w1.body.withdrawal.id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Name verification test' })
      .expect(201);
    expect(rej.body.wallet.availableBalanceKobo).toBe(1260000);
    expect(rej.body.wallet.reservedBalanceKobo).toBe(0);

    // Second withdrawal -> Approve & Finalize
    const w2 = await request(app.getHttpServer())
      .post('/api/v1/withdrawals')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ amountKobo: 200000, bankAccountId })
      .expect(201);
    const appRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/withdrawals/${w2.body.withdrawal.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);
    expect(appRes.body.wallet.availableBalanceKobo).toBe(1060000);
    expect(appRes.body.wallet.reservedBalanceKobo).toBe(0);
    expect(appRes.body.wallet.totalWithdrawnKobo).toBe(200000);

    // Double-entry Ledger Reconciliation MUST be 100% balanced
    const recRes = await request(app.getHttpServer())
      .get('/api/v1/admin/finance/reconciliation')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(recRes.body.isBalanced).toBe(true);
    expect(recRes.body.totalDebitsKobo).toBe(recRes.body.totalCreditsKobo);
    expect(recRes.body.accountMismatches).toEqual([]);
    expect(recRes.body.walletMismatches).toEqual([]);
  });

  test('7. Responsible Gambling self-exclusion blocks betting', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/responsible-gambling/self-exclude')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ type: 'TEMPORARY', days: 7, reason: 'E2E test exclusion' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/bets')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        idempotencyKey: 'bet-excluded-1',
        stakeKobo: 10000,
        selections: [{ eventId: event1Id, marketId: sel1MarketId, selectionId: sel1HomeId }],
      })
      .expect(403);
  });
});
