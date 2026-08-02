import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type {
  ApiResponse as ApiEnvelope,
  PaginatedResponse,
  Notification as NotificationInterface,
} from '@bug-hunt/contracts';

@ApiTags('notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'List notifications',
    description:
      'Returns the authenticated user\'s notifications, newest first. Supports pagination and unread-only filter.',
  })
  async listNotifications(
    @CurrentUser() user: JwtUser,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('unread') unread?: string,
  ): Promise<ApiEnvelope<PaginatedResponse<NotificationInterface>>> {
    const result = await this.notificationsService.list(
      user.id,
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
      unread === 'true',
    );
    return { data: result };
  }

  @Patch(':id/read')
  @ApiOperation({
    summary: 'Mark notification as read',
    description: 'Marks a single notification as read. Only the owning user can mark their own notification.',
  })
  async markRead(
    @Param('id') id: string,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<NotificationInterface>> {
    const result = await this.notificationsService.markRead(id, user.id);
    return { data: result };
  }

  @Patch('read-all')
  @ApiOperation({
    summary: 'Mark all notifications as read',
    description: 'Marks all unread notifications as read for the authenticated user.',
  })
  async markAllRead(
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<{ count: number }>> {
    const result = await this.notificationsService.markAllRead(user.id);
    return { data: result };
  }
}
