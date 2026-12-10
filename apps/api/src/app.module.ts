import { Module } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { CommonModule } from './common/common.module';
import { RealtimeModule } from './realtime/realtime.module';
import { NotificationsModule } from './notifications/notifications.module';
import { LedgerModule } from './ledger/ledger.module';
import { WalletModule } from './wallet/wallet.module';
import { RiskModule } from './risk/risk.module';
import { ResponsibleGamblingModule } from './responsible-gambling/rg.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { KycModule } from './kyc/kyc.module';
import { PaymentsModule } from './payments/payments.module';
import { SportsModule } from './sports/sports.module';
import { BetslipModule } from './betslip/betslip.module';
import { BettingModule } from './betting/betting.module';
import { SettlementsModule } from './settlements/settlements.module';
import { PromotionsModule } from './promotions/promotions.module';
import { SupportModule } from './support/support.module';
import { AdminModule } from './admin/admin.module';
import { HealthModule } from './health/health.module';
import { InternationalModule } from './international/international.module';
import { CasinoModule } from './casino/casino.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: process.env.NODE_ENV === 'test' ? 1000 : 180,
      },
    ]),
    PrismaModule,
    CommonModule,
    InternationalModule,
    RealtimeModule,
    NotificationsModule,
    LedgerModule,
    WalletModule,
    RiskModule,
    ResponsibleGamblingModule,
    AuthModule,
    UsersModule,
    KycModule,
    PaymentsModule,
    SportsModule,
    BetslipModule,
    BettingModule,
    SettlementsModule,
    PromotionsModule,
    SupportModule,
    AdminModule,
    CasinoModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
