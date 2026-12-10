import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { BettingService } from './betting.service';

class BetSelectionInputDto {
  @IsString()
  @IsNotEmpty()
  eventId!: string;

  @IsString()
  @IsNotEmpty()
  marketId!: string;

  @IsString()
  @IsNotEmpty()
  selectionId!: string;

  @IsInt()
  @IsOptional()
  expectedOddsScaled?: number;
}

const BETTING_SYSTEM_RULES = [
  'DOUBLES',
  'TREBLES',
  'TRIXIE',
  'PATENT',
  'YANKEE',
  'LUCKY_15',
  'CANADIAN',
  'LUCKY_31',
  'HEINZ',
  'LUCKY_63',
  'SUPER_HEINZ',
  'GOLIATH',
  'ROUND_ROBIN',
] as const;

type BettingSystemRule = (typeof BETTING_SYSTEM_RULES)[number];

class CashOutRequestDto {
  @IsNumber()
  @Min(10)
  @IsOptional()
  partialPercent?: number;
}

class PlaceBetDto {
  @IsString()
  @IsNotEmpty()
  idempotencyKey!: string;

  @IsNumber()
  @Min(100)
  stakeKobo!: number;

  @IsString()
  @IsIn(['SINGLE', 'MULTIPLE', 'ACCUMULATOR', 'SYSTEM', 'BET_BUILDER', 'SAME_GAME_MULTI'])
  @IsOptional()
  betType?: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR' | 'SYSTEM' | 'BET_BUILDER' | 'SAME_GAME_MULTI';

  @IsString()
  @IsIn(BETTING_SYSTEM_RULES)
  @IsOptional()
  systemRule?: BettingSystemRule;

  @IsNumber()
  @Min(100)
  @IsOptional()
  stakePerComboKobo?: number;

  @IsBoolean()
  @IsOptional()
  acceptOddsChanges?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BetSelectionInputDto)
  selections!: BetSelectionInputDto[];
}

@ApiTags('Betting Engine')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bets')
export class BettingController {
  constructor(private readonly bettingService: BettingService) {}

  @Post()
  placeBet(
    @Req() req: { user: JwtUserPayload; ip?: string },
    @Body() dto: PlaceBetDto,
  ) {
    return this.bettingService.placeBet(req.user.sub, dto, req.ip);
  }

  @Get()
  listBets(
    @Req() req: { user: JwtUserPayload },
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.bettingService.listUserBets(req.user.sub, status, limit ? Number(limit) : 50);
  }

  @Get(':id')
  getBet(@Req() req: { user: JwtUserPayload }, @Param('id') id: string) {
    return this.bettingService.getUserBet(req.user.sub, id);
  }

  @Get(':id/cashout-quote')
  getCashOutQuote(@Req() req: { user: JwtUserPayload }, @Param('id') id: string) {
    return this.bettingService.getCashOutQuote(req.user.sub, id);
  }

  @Post(':id/cashout')
  cashOutBet(
    @Req() req: { user: JwtUserPayload },
    @Param('id') id: string,
    @Body() dto?: CashOutRequestDto,
  ) {
    return this.bettingService.cashOutBet(req.user.sub, id, dto?.partialPercent);
  }
}
