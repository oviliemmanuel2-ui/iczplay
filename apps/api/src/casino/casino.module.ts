import { Module } from '@nestjs/common';
import { WalletModule } from '../wallet/wallet.module';
import { InternationalModule } from '../international/international.module';
import { ResponsibleGamblingModule } from '../responsible-gambling/rg.module';
import { CasinoController } from './casino.controller';
import { CasinoService } from './casino.service';

@Module({
  imports: [WalletModule, InternationalModule, ResponsibleGamblingModule],
  controllers: [CasinoController],
  providers: [CasinoService],
  exports: [CasinoService],
})
export class CasinoModule {}
