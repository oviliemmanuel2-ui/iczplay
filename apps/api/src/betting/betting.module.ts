import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { BettingService } from './betting.service';
import { BettingController } from './betting.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [BettingController],
  providers: [BettingService],
  exports: [BettingService],
})
export class BettingModule {}
