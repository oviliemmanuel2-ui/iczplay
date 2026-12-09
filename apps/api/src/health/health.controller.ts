import { Controller, Get, Header, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Health & Monitoring')
@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('health')
  async health() {
    try {
      await this.prisma.$queryRawUnsafe('SELECT 1');
      const demoSetting = await this.prisma.systemSetting.findUnique({ where: { key: 'DEMO_MODE' } });
      return {
        status: 'ok',
        service: 'iczplay-core-api',
        database: 'connected',
        demoMode: (demoSetting?.value ?? process.env.DEMO_MODE ?? 'true') === 'true',
        timestamp: new Date().toISOString(),
      };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: 'degraded',
        service: 'iczplay-core-api',
        database: 'disconnected',
        message: err instanceof Error ? err.message : 'Database connection unavailable',
        demoMode: (process.env.DEMO_MODE ?? 'true') === 'true',
        timestamp: new Date().toISOString(),
      });
    }
  }

  @Get('metrics')
  @Header('Content-Type', 'text/plain; version=0.0.4')
  async metrics() {
    const [usersCount, betsCount, pendingBets, depositsCount, openAlerts] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.bet.count(),
      this.prisma.bet.count({ where: { status: 'PENDING' } }),
      this.prisma.deposit.count({ where: { status: 'COMPLETED' } }),
      this.prisma.riskAlert.count({ where: { status: 'OPEN' } }),
    ]);

    return [
      '# HELP iczplay_registered_users_total Total registered customers',
      '# TYPE iczplay_registered_users_total gauge',
      `iczplay_registered_users_total ${usersCount}`,
      '# HELP iczplay_bets_total Total bets placed',
      '# TYPE iczplay_bets_total counter',
      `iczplay_bets_total ${betsCount}`,
      '# HELP iczplay_pending_bets_total Currently pending bets',
      '# TYPE iczplay_pending_bets_total gauge',
      `iczplay_pending_bets_total ${pendingBets}`,
      '# HELP iczplay_completed_deposits_total Total completed demo deposits',
      '# TYPE iczplay_completed_deposits_total counter',
      `iczplay_completed_deposits_total ${depositsCount}`,
      '# HELP iczplay_open_risk_alerts_total Open risk alerts',
      '# TYPE iczplay_open_risk_alerts_total gauge',
      `iczplay_open_risk_alerts_total ${openAlerts}`,
      '',
    ].join('\n');
  }
}
