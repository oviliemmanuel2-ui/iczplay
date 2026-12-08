import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { KycService } from './kyc.service';

class SubmitKycDto {
  @IsString()
  @IsIn(['NIN', 'BVN', 'PASSPORT', 'DRIVERS_LICENSE'])
  documentType!: string;

  @IsString()
  @IsNotEmpty()
  documentNumber!: string;

  @IsString()
  @IsNotEmpty()
  fullNameOnDoc!: string;

  @IsString()
  @IsNotEmpty()
  dateOfBirth!: string;
}

@ApiTags('KYC')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Get()
  getMyVerifications(@Req() req: { user: JwtUserPayload }) {
    return this.kycService.getMyVerifications(req.user.sub);
  }

  @Post()
  submit(@Req() req: { user: JwtUserPayload }, @Body() dto: SubmitKycDto) {
    return this.kycService.submit(req.user.sub, dto);
  }
}
