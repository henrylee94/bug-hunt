import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { BadgesService } from './badges.service.js';
import type { ApiResponse as ApiEnvelope, BadgePublic, UserBadgePublic } from '@bug-hunt/contracts';

@ApiTags('badges')
@Controller('badges')
export class BadgesController {
  constructor(private readonly badgesService: BadgesService) {}

  // ─── Get All Badges ─────────────────────────────────────────
  @Get()
  @ApiOperation({
    summary: 'Get all available badges',
    description: 'Returns all badge definitions that can be earned.',
  })
  async getAllBadges(): Promise<ApiEnvelope<BadgePublic[]>> {
    const badges = await this.badgesService.getAllBadges();
    return { data: badges };
  }

  // ─── Get User Badges ────────────────────────────────────────
  @Get(':userId')
  @ApiOperation({
    summary: 'Get badges earned by a user',
    description: 'Returns all badges earned by the specified user.',
  })
  @ApiParam({ name: 'userId', description: 'User UUID' })
  async getUserBadges(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<ApiEnvelope<UserBadgePublic[]>> {
    const badges = await this.badgesService.getUserBadges(userId);
    return { data: badges };
  }
}
