import { Global, Module } from '@nestjs/common';
import { SportsService } from './sports.service';
import { SportsSyncService } from './sports-sync.service';
import { SportsController } from './sports.controller';

@Global()
@Module({
  controllers: [SportsController],
  providers: [SportsService, SportsSyncService],
  exports: [SportsService, SportsSyncService],
})
export class SportsModule {}
