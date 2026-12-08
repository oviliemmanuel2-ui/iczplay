import { Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, JwtUserPayload } from '../common/guards/auth.guards';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@Req() req: { user: JwtUserPayload }, @Query('limit') limit?: string) {
    return this.notificationsService.listForUser(req.user.sub, limit ? Number(limit) : 30);
  }

  @Patch(':id/read')
  markRead(@Req() req: { user: JwtUserPayload }, @Param('id') id: string) {
    return this.notificationsService.markRead(req.user.sub, id);
  }

  @Post('read-all')
  markAllRead(@Req() req: { user: JwtUserPayload }) {
    return this.notificationsService.markAllRead(req.user.sub);
  }
}
