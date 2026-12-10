import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { CasinoService } from './casino.service';

class LaunchSessionDto {
  @IsString()
  @IsNotEmpty()
  gameSlug!: string;

  @IsString()
  @IsIn(['DEMO', 'REAL'])
  @IsOptional()
  mode?: 'DEMO' | 'REAL';
}

class CasinoCallbackDto {
  @IsString()
  @IsIn(['BET', 'WIN', 'REFUND'])
  eventType!: 'BET' | 'WIN' | 'REFUND';

  @IsString()
  @IsNotEmpty()
  providerTxId!: string;

  @IsString()
  @IsNotEmpty()
  sessionToken!: string;

  @IsNumber()
  @Min(1)
  amountKobo!: number;

  @IsString()
  @IsOptional()
  roundId?: string;

  @IsString()
  @IsOptional()
  provablyFairSeedHash?: string;
}

class ProvablyFairVerifyDto {
  @IsString()
  @IsNotEmpty()
  serverSeed!: string;

  @IsString()
  @IsNotEmpty()
  clientSeed!: string;

  @IsInt()
  @Min(0)
  nonce!: number;
}

@ApiTags('Online Casino')
@Controller('casino')
export class CasinoController {
  constructor(private readonly casinoService: CasinoService) {}

  @Get('catalog')
  getCatalog(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('provider') provider?: string,
  ) {
    return this.casinoService.getCatalog({ category, search, provider });
  }

  @Get('games/:slug')
  getGame(@Param('slug') slug: string) {
    return this.casinoService.getGameBySlug(slug);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('sessions/launch')
  launchSession(@Req() req: { user: JwtUserPayload }, @Body() dto: LaunchSessionDto) {
    return this.casinoService.launchSession(req.user.sub, dto);
  }

  @Post('callbacks/:provider')
  handleCallback(
    @Param('provider') provider: string,
    @Headers('x-iczplay-casino-signature') signature: string | undefined,
    @Body() body: CasinoCallbackDto,
  ) {
    return this.casinoService.processProviderCallback(provider, signature, body);
  }

  @Post('provably-fair/verify')
  verifyProvablyFair(@Body() dto: ProvablyFairVerifyDto) {
    return this.casinoService.verifyProvablyFairSeed(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('favorites')
  listFavorites(@Req() req: { user: JwtUserPayload }) {
    return this.casinoService.listFavorites(req.user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('favorites/:gameId')
  addFavorite(@Req() req: { user: JwtUserPayload }, @Param('gameId') gameId: string) {
    return this.casinoService.addFavorite(req.user.sub, gameId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('favorites/:gameId')
  removeFavorite(@Req() req: { user: JwtUserPayload }, @Param('gameId') gameId: string) {
    return this.casinoService.removeFavorite(req.user.sub, gameId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('history')
  listHistory(@Req() req: { user: JwtUserPayload }) {
    return this.casinoService.listHistory(req.user.sub);
  }
}
