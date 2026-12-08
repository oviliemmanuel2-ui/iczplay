import {
  calculateCombinedOddsScaled,
  calculatePotentialPayoutKobo,
  formatNGN,
  formatOdds,
  nairaToKobo,
} from '@iczplay/shared';
import { evaluateSelectionOutcome } from '../src/settlements/settlement-evaluator';
import { generateTotpCode, generateTotpSecret, verifyTotpCode } from '../src/common/totp';
import { signWebhookPayload, verifyWebhookSignature } from '../src/common/crypto.util';

describe('ICZPLAY Financial, Odds, Settlement & Security Unit Tests', () => {
  test('Integer Naira <-> Kobo conversion avoids floating-point drift', () => {
    expect(nairaToKobo(1000)).toBe(100000);
    expect(nairaToKobo('19.99')).toBe(1999);
    expect(nairaToKobo(0.1 + 0.2)).toBe(30); // 0.30000000000000004 -> 30 kobo
    expect(formatNGN(540000)).toContain('5,400.00');
  });

  test('Accumulator combined odds & payout calculation matches ICZPLAY specification (1.80 x 2.00 x 1.50 = 5.40, ₦1,000 -> ₦5,400)', () => {
    const odds = [180, 200, 150];
    const combined = calculateCombinedOddsScaled(odds);
    expect(combined).toBe(540);
    expect(formatOdds(combined)).toBe('5.40');

    const payout = calculatePotentialPayoutKobo(100000n, odds);
    expect(payout).toBe(540000n);
  });

  test('Settlement evaluator accurately evaluates all football markets & void conditions', () => {
    const match = {
      status: 'FINISHED',
      homeScore: 2,
      awayScore: 1,
      htHomeScore: 1,
      htAwayScore: 0,
      totalCorners: 11,
      totalCards: 3,
    };

    expect(evaluateSelectionOutcome('1X2', null, 'HOME', match)).toBe('WON');
    expect(evaluateSelectionOutcome('1X2', null, 'DRAW', match)).toBe('LOST');
    expect(evaluateSelectionOutcome('OVER_UNDER', '2.5', 'OVER', match)).toBe('WON');
    expect(evaluateSelectionOutcome('OVER_UNDER', '2.5', 'UNDER', match)).toBe('LOST');
    expect(evaluateSelectionOutcome('BTTS', null, 'YES', match)).toBe('WON');
    expect(evaluateSelectionOutcome('BTTS', null, 'NO', match)).toBe('LOST');
    expect(evaluateSelectionOutcome('DOUBLE_CHANCE', null, '1X', match)).toBe('WON');
    expect(evaluateSelectionOutcome('DOUBLE_CHANCE', null, 'X2', match)).toBe('LOST');
    expect(evaluateSelectionOutcome('HALF_TIME_RESULT', null, 'HOME', match)).toBe('WON');
    expect(evaluateSelectionOutcome('CORRECT_SCORE', null, '2-1', match)).toBe('WON');
    expect(evaluateSelectionOutcome('CORRECT_SCORE', null, '1-0', match)).toBe('LOST');
    expect(evaluateSelectionOutcome('ASIAN_HANDICAP', '-1.5', 'HOME_-1.5', match)).toBe('LOST'); // 2 - 1.5 = 0.5 < 1
    expect(evaluateSelectionOutcome('ASIAN_HANDICAP', '-1.5', 'AWAY_+1.5', match)).toBe('WON'); // 1 + 1.5 = 2.5 > 2
    expect(evaluateSelectionOutcome('TOTAL_CORNERS', '9.5', 'OVER', match)).toBe('WON');
    expect(evaluateSelectionOutcome('TOTAL_CARDS', '3.5', 'UNDER', match)).toBe('WON');

    // Draw No Bet on a draw must VOID
    expect(
      evaluateSelectionOutcome('DRAW_NO_BET', null, 'HOME', {
        status: 'FINISHED',
        homeScore: 1,
        awayScore: 1,
      }),
    ).toBe('VOID');

    // Cancelled / postponed match must VOID
    expect(
      evaluateSelectionOutcome('1X2', null, 'HOME', {
        status: 'CANCELLED',
        homeScore: 0,
        awayScore: 0,
      }),
    ).toBe('VOID');
  });

  test('RFC 6238 TOTP generation & verification', () => {
    const secret = generateTotpSecret();
    const code = generateTotpCode(secret);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code)).toBe(true);
    expect(verifyTotpCode(secret, '000000')).toBe(false);
  });

  test('HMAC-SHA256 webhook signature verification rejects tampered payloads', () => {
    const secret = 'test-secret';
    const payload = JSON.stringify({ reference: 'DEP-1', amountKobo: 50000 });
    const sig = signWebhookPayload(payload, secret);
    expect(verifyWebhookSignature(payload, sig, secret)).toBe(true);
    expect(verifyWebhookSignature(payload, 'deadbeef', secret)).toBe(false);
    expect(verifyWebhookSignature('{"reference":"DEP-1","amountKobo":999999}', sig, secret)).toBe(false);
  });
});
