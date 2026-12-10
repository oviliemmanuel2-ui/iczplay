import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { MARKET_CATEGORIES } from '@iczplay/shared';
import { SportsService } from './sports.service';
import { SportsSyncService } from './sports-sync.service';

@ApiTags('Sportsbook & Odds')
@Controller()
export class SportsController {
  constructor(
    private readonly sportsService: SportsService,
    private readonly sportsSyncService: SportsSyncService,
  ) {}

  @Get('sports')
  listSports() {
    return this.sportsService.listSports();
  }

  @Get('sports/status')
  async getSportsbookStatus() {
    const [dbStatus, sportsCount, liveCount, upcomingCount, completedCount, providers] =
      await Promise.all([
        this.sportsService.checkDatabaseStatus(),
        this.sportsService.countActiveSports(),
        this.sportsService.countEventsByStatus('LIVE'),
        this.sportsService.countEventsByStatus('UPCOMING'),
        this.sportsService.countEventsByStatus('FINISHED'),
        this.sportsSyncService.getProvidersSummary(),
      ]);

    const licensedOddsConfigured = Boolean(
      (process.env.SPORTRADAR_UOF_ACCESS_TOKEN || '').trim() ||
        (process.env.GENIUS_SPORTS_CLIENT_ID || '').trim() ||
        (process.env.THE_ODDS_API_KEY || '').trim() ||
        (process.env.API_SPORTS_KEY || '').trim(),
    );

    return {
      databaseConnected: dbStatus.connected,
      databaseMessage: dbStatus.connected ? null : dbStatus.message,
      dataSourceMode: dbStatus.connected ? 'MYSQL_SYNCED' : 'LIVE_PROVIDER_DIRECT',
      sportsCount,
      liveCount,
      upcomingCount,
      completedCount,
      providersConfigured: providers.configuredCount > 0,
      licensedOddsConfigured,
      configuredProviders: providers.configuredProviders,
      message:
        providers.configuredCount > 0
          ? dbStatus.connected
            ? 'External sports data provider feeds connected and synced with MySQL.'
            : 'Live external sports data feed active (direct provider stream while MySQL setup is pending).'
          : 'No external sports data provider is enabled yet (ESPN_FEED_ENABLED / THE_ODDS_API_KEY / API_SPORTS_KEY). Real fixtures and live odds appear once connected.',
    };
  }

  @Get('sports/markets/completeness')
  getMarketCompleteness(@Query('sport') sport?: string) {
    return this.sportsSyncService.getMarketCompletenessReport(sport);
  }

  @Get('sports/providers/matrix')
  getProvidersMatrix() {
    return this.sportsSyncService.getProviderEvaluationMatrix();
  }

  @Get('competitions')
  listCompetitions(
    @Query('sport') sport?: string,
    @Query('region') region?: string,
    @Query('country') country?: string,
  ) {
    return this.sportsService.listCompetitions(sport, region, country);
  }

  @Get('events')
  listEvents(
    @Query('sport') sport?: string,
    @Query('competition') competition?: string,
    @Query('country') country?: string,
    @Query('region') region?: string,
    @Query('status') status?: string,
    @Query('timeframe') timeframe?: string,
    @Query('date') date?: string,
    @Query('tzOffset') tzOffset?: string,
    @Query('featured') featured?: string,
    @Query('search') search?: string,
  ) {
    return this.sportsService.listEvents({
      sport,
      competition,
      country,
      region,
      status,
      timeframe,
      date,
      tzOffset: tzOffset ? Number(tzOffset) : undefined,
      featured,
      search,
    });
  }

  @Get('events/:id/diagnostics')
  getEventDiagnostics(@Param('id') id: string) {
    return this.sportsSyncService.getEventMarketDiagnostics(id);
  }

  @Get('events/:id')
  getEvent(@Param('id') id: string) {
    return this.sportsService.getEventById(id);
  }

  @Get('markets/catalog')
  async getMarketCatalog() {
    const templates = await this.sportsService.listMarketConfigs();
    return {
      categories: MARKET_CATEGORIES,
      templates,
    };
  }

  @Get('markets/:eventId')
  getMarkets(@Param('eventId') eventId: string) {
    return this.sportsService.getMarketsForEvent(eventId);
  }

  @Get('odds/history/:selectionId')
  getOddsHistory(@Param('selectionId') selectionId: string) {
    return this.sportsService.getOddsHistory(selectionId);
  }
}
