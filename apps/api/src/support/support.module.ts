import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SupportService } from './support.service';
import { SupportController } from './support.controller';

@Module({
  imports: [JwtModule.register({})],
  controllers: [SupportController],
  providers: [SupportService],
  exports: [SupportService],
})
export class SupportModule {}
