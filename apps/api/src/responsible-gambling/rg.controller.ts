import { Body, Controller, Get, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { ResponsibleGamblingService } from './rg.service';

class UpdateLimitsDto {
  @IsNumber()
  @IsOptional()
  dailyDepositLimitKobo?: number | null;

  @IsNumber()
  @IsOptional()
  weeklyDepositLimitKobo?: number | null;

  @IsNumber()
  @IsOptional()
  monthlyDepositLimitKobo?: number | null;

  @IsNumber()
  @IsOptional()
  dailyStakeLimitKobo?: number | null;

  @IsNumber()
  @IsOptional()
  weeklyStakeLimitKobo?: number | null;

  @IsNumber()
  @IsOptional()
  monthlyStakeLimitKobo?: number | null;

  @IsNumber()
  @IsOptional()
  dailyLossLimitKobo?: number | null;

  @IsInt()
  @IsOptional()
  sessionLimitMinutes?: number | null;
}

class TimeoutDto {
  @IsInt()
  @Min(1)
  @Max(720)
  hours!: number;
}

class SelfExcludeDto {
  @IsString()
  @IsIn(['TEMPORARY', 'PERMANENT'])
  type!: 'TEMPORARY' | 'PERMANENT';

  @IsInt()
  @Min(1)
  @Max(3650)
  @IsOptional()
  days?: number;

  @IsString()
  @IsOptional()
  reason?: string;
}

class CloseAccountDto {
  @IsString()
  @IsOptional()
  reason?: string;
}

@ApiTags('Responsible Gambling')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('responsible-gambling')
export class ResponsibleGamblingController {
  constructor(private readonly rgService: ResponsibleGamblingService) {}

  @Get('limits')
  getLimits(@Req() req: { user: JwtUserPayload }) {
    return this.rgService.getLimits(req.user.sub);
  }

  @Put('limits')
  updateLimits(@Req() req: { user: JwtUserPayload }, @Body() dto: UpdateLimitsDto) {
    return this.rgService.updateLimits(req.user.sub, dto);
  }

  @Post('timeout')
  setTimeout(@Req() req: { user: JwtUserPayload }, @Body() dto: TimeoutDto) {
    return this.rgService.setTimeout(req.user.sub, dto.hours);
  }

  @Post('self-exclude')
  selfExclude(@Req() req: { user: JwtUserPayload }, @Body() dto: SelfExcludeDto) {
    return this.rgService.selfExclude(req.user.sub, dto.type, dto.days, dto.reason);
  }

  @Post('close-account')
  closeAccount(@Req() req: { user: JwtUserPayload }, @Body() body?: CloseAccountDto) {
    return this.rgService.closeAccount(req.user.sub, body?.reason);
  }
}
