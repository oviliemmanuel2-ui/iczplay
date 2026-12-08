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

class PlaceBetDto {
  @IsString()
  @IsNotEmpty()
  idempotencyKey!: string;

  @IsNumber()
  @Min(100)
  stakeKobo!: number;

  @IsString()
  @IsIn(['SINGLE', 'MULTIPLE', 'ACCUMULATOR'])
  @IsOptional()
  betType?: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR';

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
}
