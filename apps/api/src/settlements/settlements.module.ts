import { Global, Module } from '@nestjs/common';
import { SettlementsService } from './settlements.service';

@Global()
@Module({
  providers: [SettlementsService],
  exports: [SettlementsService],
})
export class SettlementsModule {}
