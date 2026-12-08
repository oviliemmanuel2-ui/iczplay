import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ResponsibleGamblingService } from './rg.service';
import { ResponsibleGamblingController } from './rg.controller';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [ResponsibleGamblingController],
  providers: [ResponsibleGamblingService],
  exports: [ResponsibleGamblingService],
})
export class ResponsibleGamblingModule {}
