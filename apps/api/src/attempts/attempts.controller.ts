import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { AttemptsService } from './attempts.service.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { AttemptOwnerGuard } from './guards/attempt-owner.guard.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type {
  ApiResponse as ApiEnvelope,
  AttemptPublic,
  AttemptResult,
  PaginatedResponse,
} from '@bug-hunt/contracts';

@ApiTags('attempts')
@Controller('attempts')
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  // ─── Create Attempt ──────────────────────────────────────────
  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Start a new attempt for a challenge',
    description:
      'Creates an attempt record for the authenticated user. Returns existing attempt if already started (idempotent).',
  })
  async create(
    @Body('challengeId', ParseUUIDPipe) challengeId: string,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<AttemptPublic>> {
    const attempt = await this.attemptsService.createAttempt(user.id, challengeId);
    return { data: attempt };
  }

  // ─── Submit Answer ──────────────────────────────────────────
  @Post(':attemptId/submit')
  @UseGuards(JwtAuthGuard, AttemptOwnerGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Submit an answer for an attempt',
    description:
      'Submits the selected option and time taken. Calculates score with time/streak/difficulty bonuses. Idempotent for same attempt.',
  })
  @ApiParam({ name: 'attemptId', description: 'Attempt UUID' })
  async submit(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body() dto: SubmitAttemptDto,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<AttemptResult>> {
    const result = await this.attemptsService.submitAnswer(
      user.id,
      attemptId,
      dto.selectedOptionId,
      dto.timeTaken,
    );
    return { data: result };
  }

  // ─── Get Result ─────────────────────────────────────────────
  @Get(':attemptId/result')
  @UseGuards(JwtAuthGuard, AttemptOwnerGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the result of a submitted attempt',
    description:
      'Returns the full attempt result including correct answer, explanations, and scoring breakdown.',
  })
  @ApiParam({ name: 'attemptId', description: 'Attempt UUID' })
  async getResult(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<AttemptResult>> {
    const result = await this.attemptsService.getResult(attemptId, user.id);
    return { data: result };
  }

  // ─── History ────────────────────────────────────────────────
  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get attempt history for the authenticated user',
    description: 'Returns paginated list of all attempts, ordered by most recent first.',
  })
  async getHistory(
    @CurrentUser() user: JwtUser,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<PaginatedResponse<AttemptPublic>> {
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 20;
    const { data, total } = await this.attemptsService.getHistory(
      user.id,
      pageNum,
      pageSizeNum,
    );
    return {
      data,
      meta: {
        total,
        page: pageNum,
        pageSize: pageSizeNum,
        totalPages: Math.ceil(total / pageSizeNum),
      },
    };
  }
}
