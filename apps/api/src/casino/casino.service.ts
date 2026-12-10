import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { CASINO_CATEGORIES, CASINO_ORIGINALS_SPEC } from '@iczplay/shared';
import { PrismaService } from '../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { InternationalService } from '../international/international.service';
import { ResponsibleGamblingService } from '../responsible-gambling/rg.service';
import { isDatabaseUnavailableError } from '../common/prisma-exception.filter';
import { generateRef, verifyWebhookSignature } from '../common/crypto.util';

@Injectable()
export class CasinoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly international: InternationalService,
    private readonly rg: ResponsibleGamblingService,
  ) {}

  private get callbackSecret(): string {
    return (
      process.env.CASINO_WEBHOOK_SECRET ||
      process.env.WEBHOOK_SECRET ||
      'iczplay-demo-casino-hmac-secret-2026'
    );
  }

  private hasConfiguredProviderEnv(): boolean {
    return Boolean(
      (process.env.CASINO_AGGREGATOR_API_URL || '').trim() &&
        (process.env.CASINO_AGGREGATOR_API_KEY || '').trim(),
    );
  }

  async getCatalog(filters?: { category?: string; search?: string; provider?: string }) {
    const categoryFilter = filters?.category?.trim().toUpperCase();
    const searchFilter = filters?.search?.trim().toLowerCase();
    const providerFilter = filters?.provider?.trim().toLowerCase();

    try {
      const [providers, dbGames] = await Promise.all([
        this.prisma.casinoProvider.findMany({ orderBy: { createdAt: 'asc' } }),
        this.prisma.casinoGame.findMany({
          where: { isActive: true },
          include: { provider: true },
          orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
        }),
      ]);

      const activeProviders = providers.filter((p) => p.isActive && p.isLicensed);
      const gamesRaw =
        dbGames.length > 0
          ? dbGames.map((g) => ({
              id: g.id,
              slug: g.slug,
              name: g.name,
              category: g.category,
              providerCode: g.provider.code,
              providerName: g.provider.name,
              rtpBps: g.rtpBps,
              volatility: g.volatility,
              isOriginal: g.isOriginal,
              isFeatured: g.isFeatured,
              launchable: Boolean(g.provider.isActive && g.provider.isLicensed),
              status: g.provider.isActive ? 'READY' : g.provider.status || 'PROVIDER_PENDING',
              minBetMinor: Number(g.minBetMinor),
              maxBetMinor: Number(g.maxBetMinor),
              description: g.tagsJson || 'Provably Fair / Licensed Provider Title',
            }))
          : CASINO_ORIGINALS_SPEC.map((o) => ({
              id: o.slug,
              slug: o.slug,
              name: o.name,
              category: o.category,
              providerCode: 'ICZPLAY_ORIGINALS_ENGINE',
              providerName: 'ICZPLAY Provably Fair Originals',
              rtpBps: o.rtpBps,
              volatility: o.volatility,
              isOriginal: true,
              isFeatured: true,
              launchable: false,
              status: 'PROVIDER_PENDING',
              minBetMinor: 100,
              maxBetMinor: 1000000,
              description: o.description,
            }));

      const games = gamesRaw.filter((g) => {
        if (categoryFilter && categoryFilter !== 'ALL') {
          if (categoryFilter === 'ORIGINALS' && !g.isOriginal) return false;
          if (categoryFilter !== 'ORIGINALS' && categoryFilter !== 'POPULAR' && g.category !== categoryFilter) {
            return false;
          }
        }
        if (providerFilter && !g.providerCode.toLowerCase().includes(providerFilter)) return false;
        if (searchFilter && !g.name.toLowerCase().includes(searchFilter) && !g.category.toLowerCase().includes(searchFilter)) {
          return false;
        }
        return true;
      });

      const providersConfigured = activeProviders.length > 0 || this.hasConfiguredProviderEnv();

      return {
        categories: CASINO_CATEGORIES,
        providersConfigured,
        providers: providers.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          adapterType: p.adapterType,
          isLicensed: p.isLicensed,
          isActive: p.isActive,
          status: p.status,
        })),
        games,
        complianceNote: providersConfigured
          ? 'Licensed third-party casino provider connected. All wagers run through atomic seamless wallet settlement.'
          : 'No real-money casino spins are simulated. Connect certified RNG/licensed aggregator credentials (CASINO_AGGREGATOR_API_URL & CASINO_AGGREGATOR_API_KEY) and enable a licensed provider to launch live tables and slots.',
      };
    } catch (err) {
      if (!isDatabaseUnavailableError(err)) throw err;

      const games = CASINO_ORIGINALS_SPEC.map((o) => ({
        id: o.slug,
        slug: o.slug,
        name: o.name,
        category: o.category,
        providerCode: 'ICZPLAY_ORIGINALS_ENGINE',
        providerName: 'ICZPLAY Provably Fair Originals',
        rtpBps: o.rtpBps,
        volatility: o.volatility,
        isOriginal: true,
        isFeatured: true,
        launchable: false,
        status: 'PROVIDER_PENDING',
        minBetMinor: 100,
        maxBetMinor: 1000000,
        description: o.description,
      })).filter((g) => {
        if (categoryFilter && categoryFilter !== 'ALL') {
          if (categoryFilter === 'ORIGINALS' && !g.isOriginal) return false;
          if (categoryFilter !== 'ORIGINALS' && categoryFilter !== 'POPULAR' && g.category !== categoryFilter) {
            return false;
          }
        }
        if (searchFilter && !g.name.toLowerCase().includes(searchFilter)) return false;
        return true;
      });

      return {
        categories: CASINO_CATEGORIES,
        providersConfigured: this.hasConfiguredProviderEnv(),
        providers: [
          {
            id: 'pending-aggregator',
            code: 'LICENSED_AGGREGATOR_PENDING',
            name: 'Licensed Casino Aggregator (Awaiting Credentials)',
            adapterType: 'SEAMLESS_AGGREGATOR',
            isLicensed: false,
            isActive: false,
            status: 'PROVIDER_PENDING',
          },
          {
            id: 'pending-originals',
            code: 'ICZPLAY_ORIGINALS_ENGINE',
            name: 'ICZPLAY Provably Fair Originals (Awaiting Certified RNG Audit)',
            adapterType: 'PROVABLY_FAIR_ORIGINALS',
            isLicensed: false,
            isActive: false,
            status: 'PROVIDER_PENDING',
          },
        ],
        games,
        complianceNote:
          'No fake or simulated casino spins run on ICZPLAY. MySQL setup and licensed RNG/casino aggregator credentials are required to launch real sessions; HMAC-SHA256 provably-fair seed verification is live.',
      };
    }
  }

  async getGameBySlug(slug: string) {
    const catalog = await this.getCatalog();
    const game = catalog.games.find((g) => g.slug === slug);
    if (!game) throw new NotFoundException('Casino game not found');
    return game;
  }

  async launchSession(userId: string, dto: { gameSlug: string; mode?: 'DEMO' | 'REAL' }) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, wallet: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const jurisdiction = await this.international.assertJurisdictionAllowed(
      user.profile?.country || 'GB',
    );
    const minAge = jurisdiction.minAge || 18;
    if (Date.now() - user.dateOfBirth.getTime() < minAge * 365.25 * 24 * 3600 * 1000) {
      throw new ForbiddenException(`Customer does not meet ${minAge}+ age requirement`);
    }
    await this.rg.assertCanBet(userId, 0n);

    const game = await this.prisma.casinoGame.findUnique({
      where: { slug: dto.gameSlug },
      include: { provider: true },
    });
    if (!game || !game.isActive) {
      throw new NotFoundException('Casino game not found or inactive');
    }
    if (!game.provider.isActive || !game.provider.isLicensed) {
      throw new ServiceUnavailableException(
        `${game.provider.name} is awaiting licensed integration credentials and RNG certification. Fake/simulated casino sessions are disabled.`,
      );
    }
    if (dto.mode === 'REAL' && !jurisdiction.realMoneyAllowed) {
      throw new ForbiddenException(
        'Real-money casino play is disabled pending regulatory licensing in your jurisdiction',
      );
    }

    const sessionToken = crypto.randomBytes(24).toString('hex');
    const currency = user.wallet?.currency || user.profile?.currency || 'USD';
    const session = await this.prisma.casinoSession.create({
      data: {
        userId,
        gameId: game.id,
        providerId: game.providerId,
        sessionToken,
        currency,
        mode: dto.mode || 'DEMO',
        status: 'OPEN',
        launchUrl: game.provider.apiBaseUrl
          ? `${game.provider.apiBaseUrl.replace(/\/$/, '')}/launch?game=${encodeURIComponent(game.externalGameId)}&token=${sessionToken}&currency=${currency}`
          : null,
      },
    });

    return {
      sessionId: session.id,
      sessionToken: session.sessionToken,
      launchUrl: session.launchUrl,
      gameSlug: game.slug,
      providerCode: game.provider.code,
      currency,
      mode: session.mode,
    };
  }

  async processProviderCallback(
    providerCode: string,
    signature: string | undefined,
    payload: {
      eventType: 'BET' | 'WIN' | 'REFUND';
      providerTxId: string;
      sessionToken: string;
      amountKobo: number;
      roundId?: string;
      provablyFairSeedHash?: string;
    },
  ) {
    const raw = JSON.stringify(payload);
    if (!signature || !verifyWebhookSignature(raw, signature, this.callbackSecret)) {
      throw new UnauthorizedException('Invalid casino callback HMAC signature');
    }

    const existing = await this.prisma.casinoTransaction.findUnique({
      where: { providerTxId: payload.providerTxId },
    });
    if (existing) {
      return {
        idempotentReplay: true,
        transactionId: existing.id,
        reference: existing.reference,
        amountKobo: Number(existing.amountKobo),
      };
    }

    const session = await this.prisma.casinoSession.findUnique({
      where: { sessionToken: payload.sessionToken },
      include: { game: true, provider: true },
    });
    if (!session || session.provider.code !== providerCode || session.status !== 'OPEN') {
      throw new BadRequestException('Invalid or closed casino session');
    }

    const amountKobo = BigInt(Math.round(payload.amountKobo));
    if (amountKobo <= 0n) {
      throw new BadRequestException('Transaction amount must be positive');
    }

    const reference = generateRef('CAS');

    const { txRecord, wallet } = await this.prisma.$transaction(async (tx) => {
      const ledgerResult =
        payload.eventType === 'BET'
          ? await this.walletService.settleCasinoDebit(tx, {
              userId: session.userId,
              amountKobo,
              reference,
              gameSlug: session.game.slug,
            })
          : await this.walletService.settleCasinoCredit(tx, {
              userId: session.userId,
              amountKobo,
              reference,
              gameSlug: session.game.slug,
              type: payload.eventType === 'REFUND' ? 'REFUND' : 'WIN',
            });

      const created = await tx.casinoTransaction.create({
        data: {
          reference,
          providerTxId: payload.providerTxId,
          sessionId: session.id,
          userId: session.userId,
          gameId: session.gameId,
          type: payload.eventType,
          amountKobo,
          currency: session.currency,
          roundId: payload.roundId ?? null,
          provablyFairSeedHash: payload.provablyFairSeedHash ?? null,
          ledgerTxId: ledgerResult.ledgerTx.id,
        },
      });
      return { txRecord: created, wallet: ledgerResult.wallet };
    });

    this.walletService.emitWalletUpdate(session.userId, wallet);
    return {
      idempotentReplay: false,
      transactionId: txRecord.id,
      reference: txRecord.reference,
      amountKobo: Number(txRecord.amountKobo),
      wallet,
    };
  }

  verifyProvablyFairSeed(input: {
    serverSeed: string;
    clientSeed: string;
    nonce: number;
  }) {
    if (!input.serverSeed?.trim() || !input.clientSeed?.trim() || !Number.isInteger(input.nonce) || input.nonce < 0) {
      throw new BadRequestException('serverSeed, clientSeed, and non-negative integer nonce are required');
    }

    const message = `${input.clientSeed.trim()}:${input.nonce}`;
    const serverSeedHash = crypto
      .createHash('sha256')
      .update(input.serverSeed.trim())
      .digest('hex');
    const hmacHex = crypto
      .createHmac('sha256', input.serverSeed.trim())
      .update(message)
      .digest('hex');

    // Use first 4 bytes to compute uniform 32-bit float in [0, 1) and deterministic roll 0.00..99.99
    const first8 = hmacHex.slice(0, 8);
    const intVal = Number.parseInt(first8, 16);
    const normalizedFloat = intVal / 0x100000000;
    const rollOutOf100 = Math.floor(normalizedFloat * 10000) / 100;

    return {
      algorithm: 'HMAC-SHA256',
      serverSeedHash,
      message,
      hmacHex,
      normalizedFloat,
      rollOutOf100,
    };
  }

  async listFavorites(userId: string) {
    const items = await this.prisma.casinoFavorite.findMany({
      where: { userId },
      include: { game: true },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((f) => ({
      gameId: f.gameId,
      slug: f.game.slug,
      name: f.game.name,
      category: f.game.category,
    }));
  }

  async addFavorite(userId: string, gameId: string) {
    const game = await this.prisma.casinoGame.findUnique({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Casino game not found');
    await this.prisma.casinoFavorite.upsert({
      where: { userId_gameId: { userId, gameId } },
      update: {},
      create: { userId, gameId },
    });
    return { success: true };
  }

  async removeFavorite(userId: string, gameId: string) {
    await this.prisma.casinoFavorite.deleteMany({ where: { userId, gameId } });
    return { success: true };
  }

  async listHistory(userId: string) {
    const [sessions, transactions] = await Promise.all([
      this.prisma.casinoSession.findMany({
        where: { userId },
        include: { game: true, provider: true },
        orderBy: { startedAt: 'desc' },
        take: 30,
      }),
      this.prisma.casinoTransaction.findMany({
        where: { userId },
        include: { game: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return {
      sessions,
      transactions: transactions.map((t) => ({
        ...t,
        amountKobo: Number(t.amountKobo),
      })),
    };
  }
}
