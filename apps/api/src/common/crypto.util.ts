import * as crypto from 'crypto';

export function generateRef(prefix: string): string {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

export function signWebhookPayload(payloadString: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadString).digest('hex');
}

export function verifyWebhookSignature(payloadString: string, signature: string, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = signWebhookPayload(payloadString, secret);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function serializeWallet(wallet: {
  id: string;
  userId: string;
  currency: string;
  availableBalanceKobo: bigint;
  reservedBalanceKobo: bigint;
  pendingDepositKobo: bigint;
  totalDepositedKobo: bigint;
  totalWithdrawnKobo: bigint;
  totalWinningsKobo: bigint;
  updatedAt: Date;
}) {
  return {
    id: wallet.id,
    userId: wallet.userId,
    currency: wallet.currency,
    availableBalanceKobo: Number(wallet.availableBalanceKobo),
    reservedBalanceKobo: Number(wallet.reservedBalanceKobo),
    pendingDepositKobo: Number(wallet.pendingDepositKobo),
    totalDepositedKobo: Number(wallet.totalDepositedKobo),
    totalWithdrawnKobo: Number(wallet.totalWithdrawnKobo),
    totalWinningsKobo: Number(wallet.totalWinningsKobo),
    updatedAt: wallet.updatedAt,
  };
}
