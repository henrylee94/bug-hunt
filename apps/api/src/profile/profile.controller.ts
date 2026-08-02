import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ProfileService } from './profile.service.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { OptionalUser } from '../auth/decorators/optional-user.decorator.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type { ApiResponse as ApiEnvelope, ProfilePublic, ProfileFull } from '@bug-hunt/contracts';

@ApiTags('profile')
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // ─── Get My Profile ─────────────────────────────────────────
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the authenticated user\'s full profile',
    description: 'Returns the full profile including stats, badges, and streak info.',
  })
  async getMyProfile(
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ProfileFull>> {
    const profile = await this.profileService.getProfile(user.id);
    return { data: profile };
  }

  // ─── Update My Profile ──────────────────────────────────────
  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update the authenticated user\'s profile',
    description: 'Updates display name, bio, avatar URL, and public/private visibility.',
  })
  async updateMyProfile(
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<ApiEnvelope<ProfilePublic>> {
    const profile = await this.profileService.updateProfile(user.id, dto);
    return { data: profile };
  }

  // ─── Get Public Profile ─────────────────────────────────────
  @Get(':userId/public')
  @ApiOperation({
    summary: 'Get a user\'s public profile',
    description:
      'Returns the public profile for any user. If the profile is private, only basic info is returned. Authenticated users viewing their own profile get full stats.',
  })
  @ApiParam({ name: 'userId', description: 'User UUID' })
  async getPublicProfile(
    @Param('userId', ParseUUIDPipe) userId: string,
    @OptionalUser() viewer: JwtUser | null,
  ): Promise<ApiEnvelope<ProfilePublic | ProfileFull>> {
    const profile = await this.profileService.getPublicProfile(viewer?.id ?? null, userId);
    return { data: profile };
  }
}
