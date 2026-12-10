import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { PaymentsService } from './payments.service';

class InitiateDepositDto {
  @IsNumber()
  @Min(100)
  amountKobo!: number;

  @IsString()
  @IsOptional()
  providerCode?: string;

  @IsString()
  @IsOptional()
  method?: string;

  @IsBoolean()
  @IsOptional()
  realMoneyRequested?: boolean;
}

class ConfirmDemoDepositDto {
  @IsString()
  @IsNotEmpty()
  reference!: string;
}

class RequestWithdrawalDto {
  @IsNumber()
  @Min(10000)
  amountKobo!: number;

  @IsString()
  @IsNotEmpty()
  bankAccountId!: string;

  @IsBoolean()
  @IsOptional()
  realMoneyRequested?: boolean;
}

class WebhookPayloadDto {
  @IsString()
  @IsNotEmpty()
  eventType!: string;

  @IsString()
  @IsNotEmpty()
  reference!: string;

  @IsString()
  @IsOptional()
  providerRef?: string;

  @IsNumber()
  amountKobo!: number;

  @IsString()
  @IsNotEmpty()
  currency!: string;
}

@ApiTags('Deposits & Withdrawals')
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('payments/methods')
  listPaymentMethods(
    @Query('country') country?: string,
    @Query('currency') currency?: string,
  ) {
    return this.paymentsService.listEligiblePaymentMethods(country, currency);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('deposits/initiate')
  initiateDeposit(@Req() req: { user: JwtUserPayload }, @Body() dto: InitiateDepositDto) {
    return this.paymentsService.initiateDeposit(req.user.sub, dto);
  }

  @Post('deposits/webhook/:provider')
  webhook(
    @Param('provider') provider: string,
    @Headers('x-iczplay-signature') signature: string,
    @Body() payload: WebhookPayloadDto,
  ) {
    return this.paymentsService.processDepositWebhook(provider, signature, payload);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('deposits/demo-confirm')
  confirmDemo(@Req() req: { user: JwtUserPayload }, @Body() dto: ConfirmDemoDepositDto) {
    return this.paymentsService.confirmDemoDeposit(req.user.sub, dto.reference);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('deposits')
  listDeposits(@Req() req: { user: JwtUserPayload }) {
    return this.paymentsService.listDeposits(req.user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('withdrawals')
  requestWithdrawal(@Req() req: { user: JwtUserPayload }, @Body() dto: RequestWithdrawalDto) {
    return this.paymentsService.requestWithdrawal(req.user.sub, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('withdrawals')
  listWithdrawals(@Req() req: { user: JwtUserPayload }) {
    return this.paymentsService.listWithdrawals(req.user.sub);
  }
}
