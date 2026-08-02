import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { LeaderboardService } from './leaderboard.service.js';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type {
  ApiResponse as ApiEnvelope,
  LeaderboardResponse,
  UserRank,
} from '@bug-hunt/contracts';

@ApiTags('leaderboard')
@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  // ─── Weekly Leaderboard ─────────────────────────────────────
  @Get('weekly')
  @ApiOperation({
    summary: 'Get weekly leaderboard',
    description: 'Returns the top scorers for the last 7 days.',
  })
  async getWeekly(
    @Query() query: LeaderboardQueryDto,
  ): Promise<ApiEnvelope<LeaderboardResponse>> {
    const result = await this.leaderboardService.getWeeklyTop(
      query.limit ?? 50,
      query.offset ?? 0,
    );
    return { data: result };
  }

  // ─── All-Time Leaderboard ───────────────────────────────────
  @Get('all-time')
  @ApiOperation({
    summary: 'Get all-time leaderboard',
    description: 'Returns the top scorers of all time.',
  })
  async getAllTime(
    @Query() query: LeaderboardQueryDto,
  ): Promise<ApiEnvelope<LeaderboardResponse>> {
    const result = await this.leaderboardService.getAllTimeTop(
      query.limit ?? 50,
      query.offset ?? 0,
    );
    return { data: result };
  }

  // ─── User Rank ──────────────────────────────────────────────
  @Get('rank')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the authenticated user\'s leaderboard rank',
    description: 'Returns the user\'s rank, total score, and challenges completed for the specified period.',
  })
  async getMyRank(
    @CurrentUser() user: JwtUser,
    @Query('period') period?: 'weekly' | 'all-time',
  ): Promise<ApiEnvelope<UserRank>> {
    const result = await this.leaderboardService.getUserRank(
      user.id,
      period ?? 'all-time',
    );
    return { data: result };
  }
}
