import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SportsService } from './sports.service';

@ApiTags('Sportsbook & Odds')
@Controller()
export class SportsController {
  constructor(private readonly sportsService: SportsService) {}

  @Get('sports')
  listSports() {
    return this.sportsService.listSports();
  }

  @Get('competitions')
  listCompetitions(@Query('sport') sport?: string) {
    return this.sportsService.listCompetitions(sport);
  }

  @Get('events')
  listEvents(
    @Query('sport') sport?: string,
    @Query('competition') competition?: string,
    @Query('status') status?: string,
    @Query('timeframe') timeframe?: string,
    @Query('featured') featured?: string,
    @Query('search') search?: string,
  ) {
    return this.sportsService.listEvents({ sport, competition, status, timeframe, featured, search });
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
