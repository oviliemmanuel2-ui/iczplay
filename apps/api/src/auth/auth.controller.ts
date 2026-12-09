import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { AuthService } from './auth.service';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';

class RegisterDto {
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsString()
  @IsNotEmpty()
  dateOfBirth!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsOptional()
  referralCode?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  language?: string;
}

class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;

  @IsString()
  @IsOptional()
  totpCode?: string;
}

class RefreshDto {
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

class ForgotPasswordDto {
  @IsEmail()
  email!: string;
}

class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}

class TotpCodeDto {
  @IsString()
  @IsNotEmpty()
  code!: string;
}

class VerifyPhoneDto {
  @IsString()
  @IsNotEmpty()
  code!: string;
}

class VerifyEmailDto {
  @IsString()
  @IsOptional()
  token?: string;
}

class LogoutDto {
  @IsString()
  @IsOptional()
  refreshToken?: string;
}

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(
    @Body() dto: RegisterDto,
    @Req() req: { ip?: string; headers?: Record<string, string> },
  ) {
    return this.authService.register(dto, req.ip, req.headers?.['user-agent']);
  }

  @Post('login')
  login(
    @Body() dto: LoginDto,
    @Req() req: { ip?: string; headers?: Record<string, string> },
  ) {
    return this.authService.login(dto, req.ip, req.headers?.['user-agent']);
  }

  @Post('admin/login')
  adminLogin(@Body() dto: LoginDto, @Req() req: { ip?: string }) {
    return this.authService.adminLogin(dto, req.ip);
  }

  @Post('refresh')
  refresh(
    @Body() dto: RefreshDto,
    @Req() req: { ip?: string; headers?: Record<string, string> },
  ) {
    return this.authService.refresh(dto.refreshToken, req.ip, req.headers?.['user-agent']);
  }

  @Post('forgot-password')
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout(@Req() req: { user: JwtUserPayload }, @Body() body?: LogoutDto) {
    return this.authService.logout(req.user.sub, body?.refreshToken);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('verify-email')
  verifyEmail(@Req() req: { user: JwtUserPayload }, @Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(req.user.sub, dto.token);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('verify-phone')
  verifyPhone(@Req() req: { user: JwtUserPayload }, @Body() dto: VerifyPhoneDto) {
    return this.authService.verifyPhone(req.user.sub, dto.code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('2fa/setup')
  setup2fa(@Req() req: { user: JwtUserPayload }) {
    return this.authService.setupTwoFactor(req.user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('2fa/enable')
  enable2fa(@Req() req: { user: JwtUserPayload }, @Body() dto: TotpCodeDto) {
    return this.authService.enableTwoFactor(req.user.sub, dto.code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('2fa/disable')
  disable2fa(@Req() req: { user: JwtUserPayload }, @Body() dto: TotpCodeDto) {
    return this.authService.disableTwoFactor(req.user.sub, dto.code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  listSessions(@Req() req: { user: JwtUserPayload }) {
    return this.authService.listSessions(req.user.sub);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('sessions/:id')
  revokeSession(@Req() req: { user: JwtUserPayload }, @Param('id') id: string) {
    return this.authService.revokeSession(req.user.sub, id);
  }
}
