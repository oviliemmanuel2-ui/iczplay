import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { BetslipService } from './betslip.service';
import { BetslipController } from './betslip.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [BetslipController],
  providers: [BetslipService],
  exports: [BetslipService],
})
export class BetslipModule {}
