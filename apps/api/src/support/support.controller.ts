import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { SupportService } from './support.service';

class CreateTicketDto {
  @IsString()
  @IsIn(['GENERAL', 'PAYMENT_DISPUTE', 'BET_DISPUTE', 'KYC', 'ACCOUNT', 'RESPONSIBLE_GAMBLING'])
  category!: string;

  @IsString()
  @IsNotEmpty()
  subject!: string;

  @IsString()
  @IsNotEmpty()
  message!: string;

  @IsString()
  @IsOptional()
  priority?: string;
}

class TicketMessageDto {
  @IsString()
  @IsNotEmpty()
  body!: string;
}

@ApiTags('Customer Support')
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('faq')
  getFaq() {
    return this.supportService.getFaq();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('tickets')
  listTickets(@Req() req: { user: JwtUserPayload }) {
    return this.supportService.listTickets(req.user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('tickets')
  createTicket(@Req() req: { user: JwtUserPayload }, @Body() dto: CreateTicketDto) {
    return this.supportService.createTicket(req.user.sub, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('tickets/:id')
  getTicket(@Req() req: { user: JwtUserPayload }, @Param('id') id: string) {
    return this.supportService.getTicket(req.user.sub, id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('tickets/:id/messages')
  addMessage(
    @Req() req: { user: JwtUserPayload },
    @Param('id') id: string,
    @Body() dto: TicketMessageDto,
  ) {
    return this.supportService.addUserMessage(req.user.sub, id, dto.body);
  }
}
