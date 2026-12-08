import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload, OptionalJwtAuthGuard } from '../common/guards/auth.guards';
import { PromotionsService } from './promotions.service';

class ClaimPromoDto {
  @IsString()
  @IsNotEmpty()
  code!: string;
}

@ApiTags('Promotions')
@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  list(@Req() req: { user?: JwtUserPayload }) {
    return this.promotionsService.listPromotions(req.user?.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('claim')
  claim(@Req() req: { user: JwtUserPayload }, @Body() dto: ClaimPromoDto) {
    return this.promotionsService.claimByCode(req.user.sub, dto.code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('apply-code')
  applyCode(@Req() req: { user: JwtUserPayload }, @Body() dto: ClaimPromoDto) {
    return this.promotionsService.claimByCode(req.user.sub, dto.code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('referrals')
  referrals(@Req() req: { user: JwtUserPayload }) {
    return this.promotionsService.getReferrals(req.user.sub);
  }
}
