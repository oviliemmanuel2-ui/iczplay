import { Global, Module } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { CacheService } from '../common/cache.service';

@Global()
@Module({
  providers: [AuditService, CacheService],
  exports: [AuditService, CacheService],
})
export class CommonModule {}
