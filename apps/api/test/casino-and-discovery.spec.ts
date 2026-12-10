import {
  calculateEachWaySummary,
  calculateImpliedProbabilityPct,
  calculatePartialCashOutMinor,
  calculatePotentialProfitMinor,
  calculateSystemBetSummary,
  ESPORTS_COMPETITIONS_CATALOG,
  formatOddsByFormat,
  resolveDynamicMarketMetadata,
  validateSameGameCompatibility,
} from '@iczplay/shared';
import { CasinoService } from '../src/casino/casino.service';
import type { InternationalService } from '../src/international/international.service';
import type { NotificationsService } from '../src/notifications/notifications.service';
import { PaymentsService } from '../src/payments/payments.service';
import type { PrismaService } from '../src/prisma/prisma.service';
import type { ResponsibleGamblingService } from '../src/responsible-gambling/rg.service';
import type { WalletService } from '../src/wallet/wallet.service';

describe('ICZPLAY Odds Formats, 13 System Bets, Dynamic Market Discovery, Partial Cash-Out, Casino & Jurisdiction Payments', () => {
  test('Supports all 6 odds formats, implied probability & net profit calculation', () => {
    expect(formatOddsByFormat(250, 'DECIMAL')).toBe('2.50');
    expect(formatOddsByFormat(250, 'FRACTIONAL')).toBe('3/2');
    expect(formatOddsByFormat(250, 'AMERICAN')).toBe('+150');
    expect(formatOddsByFormat(250, 'HONG_KONG')).toBe('1.50');
    expect(formatOddsByFormat(150, 'MALAY')).toBe('0.50');
    expect(formatOddsByFormat(250, 'MALAY')).toBe('-0.67');
    expect(formatOddsByFormat(250, 'INDONESIAN')).toBe('+1.50');
    expect(formatOddsByFormat(150, 'INDONESIAN')).toBe('-2.00');

    expect(calculateImpliedProbabilityPct(200)).toBe(50.0);
    expect(calculatePotentialProfitMinor(1000n, 2500n)).toBe(1500n);
  });

  test('Calculates exact BigInt combination counts across extended system bet rules & partial cash-out', () => {
    expect(calculateSystemBetSummary([200, 200, 200, 200], 100n, 'LUCKY_15').combinationCount).toBe(15);
    expect(calculateSystemBetSummary([200, 200, 200, 200, 200], 100n, 'CANADIAN').combinationCount).toBe(26);
    expect(calculateSystemBetSummary([200, 200, 200, 200, 200], 100n, 'LUCKY_31').combinationCount).toBe(31);
    expect(calculateSystemBetSummary([200, 200, 200, 200, 200, 200], 100n, 'HEINZ').combinationCount).toBe(57);
    expect(calculateSystemBetSummary([200, 200, 200, 200, 200, 200], 100n, 'LUCKY_63').combinationCount).toBe(63);
    expect(calculateSystemBetSummary([200, 200, 200, 200, 200, 200, 200], 100n, 'SUPER_HEINZ').combinationCount).toBe(120);
    expect(calculateSystemBetSummary([200, 200, 200, 200, 200, 200, 200, 200], 100n, 'GOLIATH').combinationCount).toBe(247);
    expect(calculateSystemBetSummary([200, 200, 200], 100n, 'ROUND_ROBIN').combinationCount).toBe(4);

    const partial = calculatePartialCashOutMinor({
      fullCashOutOfferMinor: 20000n,
      stakeMinor: 10000n,
      potentialPayoutMinor: 40000n,
      partialPercent: 50,
    });
    expect(partial.cashOutMinor).toBe(10000n);
    expect(partial.settledStakeMinor).toBe(5000n);
    expect(partial.remainingStakeMinor).toBe(5000n);
    expect(partial.remainingPotentialPayoutMinor).toBe(20000n);

    const ew = calculateEachWaySummary(1000n, 500, 4);
    expect(ew.totalStakeMinor).toBe(2000n);
    expect(ew.placeOddsScaled).toBe(200);
    expect(ew.maxPayoutMinor).toBe(7000n);
  });

  test('Covers 12 Esports competitions & dynamically classifies both known and unknown provider markets', () => {
    expect(ESPORTS_COMPETITIONS_CATALOG.length).toBe(12);

    expect(resolveDynamicMarketMetadata('h2h', 'Match Odds', 'football').marketType).toBe('1X2');
    expect(resolveDynamicMarketMetadata('spreads', 'Spread', 'ice-hockey').marketType).toBe('PUCK_LINE');

    const unknownCorner = resolveDynamicMarketMetadata('team_first_half_corners', 'First Half Team Corners', 'football');
    expect(unknownCorner.isKnown).toBe(false);
    expect(unknownCorner.category).toBe('CORNERS');
    expect(unknownCorner.marketType).toBe('PROVIDER_TEAM_FIRST_HALF_CORNERS');

    const unknownPlayer = resolveDynamicMarketMetadata('player_shots_on_goal', 'Player Shots on Goal', 'ice-hockey');
    expect(unknownPlayer.category).toBe('PLAYERS');
  });

  test('Same Game Multi compatibility rejects conflicting market pairs on the same event', () => {
    expect(
      validateSameGameCompatibility([
        { eventId: 'e1', marketId: 'm1', marketType: '1X2', selectionCode: 'HOME' },
        { eventId: 'e1', marketId: 'm2', marketType: 'OVER_UNDER', selectionCode: 'OVER_2.5' },
      ]).valid,
    ).toBe(true);

    const conflict = validateSameGameCompatibility([
      { eventId: 'e1', marketId: 'm1', marketType: '1X2', selectionCode: 'HOME' },
      { eventId: 'e1', marketId: 'm2', marketType: 'DRAW_NO_BET', selectionCode: 'HOME' },
    ]);
    expect(conflict.valid).toBe(false);
  });

  test('CasinoService provides HMAC-SHA256 deterministic provably-fair verifier & honest catalog status', async () => {
    const dbErr = new Error(
      'Error validating datasource `db`: the URL must start with the protocol `mysql://`.',
    );
    const mockPrisma = {
      casinoProvider: { findMany: jest.fn().mockRejectedValue(dbErr) },
      casinoGame: { findMany: jest.fn().mockRejectedValue(dbErr) },
    } as unknown as PrismaService;

    const casino = new CasinoService(
      mockPrisma,
      {} as WalletService,
      {} as InternationalService,
      {} as ResponsibleGamblingService,
    );

    const verifiedA = casino.verifyProvablyFairSeed({
      serverSeed: 'secret-server-seed',
      clientSeed: 'client-123',
      nonce: 7,
    });
    const verifiedB = casino.verifyProvablyFairSeed({
      serverSeed: 'secret-server-seed',
      clientSeed: 'client-123',
      nonce: 7,
    });
    expect(verifiedA.algorithm).toBe('HMAC-SHA256');
    expect(verifiedA.hmacHex).toBe(verifiedB.hmacHex);
    expect(verifiedA.rollOutOf100).toBeGreaterThanOrEqual(0);
    expect(verifiedA.rollOutOf100).toBeLessThan(100);

    const catalog = await casino.getCatalog();
    expect(catalog.categories.length).toBe(15);
    expect(catalog.providersConfigured).toBe(false);
    expect(catalog.games.every((g) => g.launchable === false)).toBe(true);
  });

  test('PaymentsService filters international payment methods strictly by jurisdiction & blocks restricted countries', async () => {
    const dbErr = new Error(
      'Error validating datasource `db`: the URL must start with the protocol `mysql://`.',
    );
    const mockPrisma = {
      country: { findUnique: jest.fn().mockRejectedValue(dbErr) },
      paymentMethodConfig: { findMany: jest.fn().mockRejectedValue(dbErr) },
    } as unknown as PrismaService;

    const payments = new PaymentsService(
      mockPrisma,
      {} as WalletService,
      {} as NotificationsService,
      {} as ResponsibleGamblingService,
      {} as InternationalService,
    );

    const br = await payments.listEligiblePaymentMethods('BR', 'BRL');
    expect(br.methods.some((m) => m.code === 'BRAZIL_PIX')).toBe(true);
    expect(br.methods.some((m) => m.code === 'NIGERIA_BANK_PAYSTACK')).toBe(false);

    const ng = await payments.listEligiblePaymentMethods('NG', 'NGN');
    expect(ng.methods.some((m) => m.code === 'NIGERIA_BANK_PAYSTACK')).toBe(true);
    expect(ng.methods.some((m) => m.code === 'BRAZIL_PIX')).toBe(false);

    const sg = await payments.listEligiblePaymentMethods('SG', 'USD');
    expect(sg.jurisdictionStatus).toBe('RESTRICTED');
    expect(sg.methods).toEqual([]);
  });
});
