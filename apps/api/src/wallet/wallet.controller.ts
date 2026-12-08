import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { WalletService } from './wallet.service';

class AddBankAccountDto {
  @IsString()
  @IsNotEmpty()
  bankName!: string;

  @IsString()
  @IsNotEmpty()
  bankCode!: string;

  @IsString()
  @Matches(/^\d{10}$/, { message: 'Account number must be a 10-digit NUBAN' })
  accountNumber!: string;

  @IsString()
  @IsNotEmpty()
  accountName!: string;
}

@ApiTags('Wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  getWallet(@Req() req: { user: JwtUserPayload }) {
    return this.walletService.getWallet(req.user.sub);
  }

  @Get('transactions')
  getTransactions(
    @Req() req: { user: JwtUserPayload },
    @Query('type') type?: string,
    @Query('limit') limit?: string,
  ) {
    return this.walletService.getTransactions(req.user.sub, type, limit ? Number(limit) : 50);
  }

  @Get('bank-accounts')
  listBankAccounts(@Req() req: { user: JwtUserPayload }) {
    return this.walletService.listBankAccounts(req.user.sub);
  }

  @Post('bank-accounts')
  addBankAccount(@Req() req: { user: JwtUserPayload }, @Body() dto: AddBankAccountDto) {
    return this.walletService.addBankAccount(req.user.sub, dto);
  }

  @Delete('bank-accounts/:id')
  deleteBankAccount(@Req() req: { user: JwtUserPayload }, @Param('id') id: string) {
    return this.walletService.deleteBankAccount(req.user.sub, id);
  }
}
