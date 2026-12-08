import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PromotionsService } from './promotions.service';
import { PromotionsController } from './promotions.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [PromotionsController],
  providers: [PromotionsService],
  exports: [PromotionsService],
})
export class PromotionsModule {}
