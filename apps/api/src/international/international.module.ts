import { Global, Module } from '@nestjs/common';
import { InternationalController } from './international.controller';
import { InternationalService } from './international.service';

@Global()
@Module({
  controllers: [InternationalController],
  providers: [InternationalService],
  exports: [InternationalService],
})
export class InternationalModule {}
