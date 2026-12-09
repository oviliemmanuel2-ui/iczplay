import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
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
    const [sportsCount, liveCount, upcomingCount, providers] = await Promise.all([
      this.sportsService.countActiveSports(),
      this.sportsService.countEventsByStatus('LIVE'),
      this.sportsService.countEventsByStatus('UPCOMING'),
      this.sportsSyncService.getProvidersSummary(),
    ]);

    return {
      sportsCount,
      liveCount,
      upcomingCount,
      providersConfigured: providers.configuredCount > 0,
      configuredProviders: providers.configuredProviders,
      message:
        providers.configuredCount > 0
          ? 'External sports data provider feeds connected.'
          : 'No external sports data provider API key is configured yet (THE_ODDS_API_KEY / API_SPORTS_KEY). Real fixtures and live odds appear once connected and synced.',
    };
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

  @Get('events/:id')
  getEvent(@Param('id') id: string) {
    return this.sportsService.getEventById(id);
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
