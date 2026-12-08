import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { KycService } from './kyc.service';
import { KycController } from './kyc.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [KycController],
  providers: [KycService],
  exports: [KycService],
})
export class KycModule {}
