import { Body, Controller, Delete, Get, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { BetslipService } from './betslip.service';

class SlipItemDto {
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

class PutSlipDto {
  @IsNumber()
  @IsOptional()
  stakeKobo?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SlipItemDto)
  items!: SlipItemDto[];
}

const SYSTEM_RULE_LIST = [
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

type SystemRuleInput = (typeof SYSTEM_RULE_LIST)[number];

class ValidateSlipDto {
  @IsNumber()
  stakeKobo!: number;

  @IsString()
  @IsIn(['SINGLE', 'MULTIPLE', 'ACCUMULATOR', 'SYSTEM', 'BET_BUILDER', 'SAME_GAME_MULTI'])
  @IsOptional()
  betType?: 'SINGLE' | 'MULTIPLE' | 'ACCUMULATOR' | 'SYSTEM' | 'BET_BUILDER' | 'SAME_GAME_MULTI';

  @IsString()
  @IsIn(SYSTEM_RULE_LIST)
  @IsOptional()
  systemRule?: SystemRuleInput;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SlipItemDto)
  items!: SlipItemDto[];
}

@ApiTags('Betting Slip')
@Controller('betslip')
export class BetslipController {
  constructor(private readonly betslipService: BetslipService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get()
  getSlip(@Req() req: { user: JwtUserPayload }) {
    return this.betslipService.getSlip(req.user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Put()
  putSlip(@Req() req: { user: JwtUserPayload }, @Body() dto: PutSlipDto) {
    return this.betslipService.putSlip(req.user.sub, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete()
  clearSlip(@Req() req: { user: JwtUserPayload }) {
    return this.betslipService.clearSlip(req.user.sub);
  }

  @Post('validate')
  validate(@Body() dto: ValidateSlipDto) {
    return this.betslipService.validateSelections(dto.items, dto.stakeKobo, {
      betType: dto.betType,
      systemRule: dto.systemRule,
    });
  }
}
