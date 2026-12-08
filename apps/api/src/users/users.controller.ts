import { Body, Controller, Get, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { UsersService } from './users.service';

class UpdateMeDto {
  @IsString()
  @IsOptional()
  fullName?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  state?: string;

  @IsBoolean()
  @IsOptional()
  notifyEmail?: boolean;

  @IsBoolean()
  @IsOptional()
  notifySms?: boolean;

  @IsBoolean()
  @IsOptional()
  notifyPush?: boolean;

  @IsBoolean()
  @IsOptional()
  notifyOddsChanges?: boolean;

  @IsBoolean()
  @IsOptional()
  notifyPromotions?: boolean;
}

class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@Req() req: { user: JwtUserPayload }) {
    return this.usersService.getMe(req.user.sub);
  }

  @Patch('me')
  updateMe(@Req() req: { user: JwtUserPayload }, @Body() dto: UpdateMeDto) {
    return this.usersService.updateMe(req.user.sub, dto);
  }

  @Post('me/change-password')
  changePassword(@Req() req: { user: JwtUserPayload }, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(req.user.sub, dto.currentPassword, dto.newPassword);
  }

  @Get('me/dashboard')
  getDashboard(@Req() req: { user: JwtUserPayload }) {
    return this.usersService.getDashboard(req.user.sub);
  }

  @Get('me/activity-statement')
  getActivityStatement(@Req() req: { user: JwtUserPayload }) {
    return this.usersService.getActivityStatement(req.user.sub);
  }

  @Get('me/security-events')
  getSecurityEvents(@Req() req: { user: JwtUserPayload }) {
    return this.usersService.getSecurityEvents(req.user.sub);
  }
}
