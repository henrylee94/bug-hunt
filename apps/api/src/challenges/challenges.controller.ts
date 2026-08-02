import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { ChallengesService } from './challenges.service.js';
import { CreateChallengeDto } from './dto/create-challenge.dto.js';
import { UpdateChallengeDto } from './dto/update-challenge.dto.js';
import { ReviewChallengeDto } from './dto/review-challenge.dto.js';
import { ListChallengesDto } from './dto/list-challenges.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ChallengeAuthorGuard } from './guards/challenge-author.guard.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type { Role } from '@bug-hunt/contracts';
import type { ApiResponse as ApiEnvelope, ChallengePublic, PaginatedResponse } from '@bug-hunt/contracts';

@ApiTags('challenges')
@Controller('challenges')
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  // ─── List / Read ───────────────────────────────────────────────
  @Get()
  @ApiOperation({ summary: 'List published challenges (public)' })
  async findAll(
    @Query() query: ListChallengesDto,
  ): Promise<PaginatedResponse<ChallengePublic>> {
    // Public listing: always filter to PUBLISHED only
    const publicQuery = { ...query, state: 'PUBLISHED' as const };
    const { data, total } = await this.challengesService.findAll(publicQuery);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    return {
      data,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single challenge by ID' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.findById(id);
    if (!challenge) {
      return { data: null as unknown as ChallengePublic };
    }
    return { data: this.challengesService.toPublic(challenge) };
  }

  // ─── Create ────────────────────────────────────────────────────
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN' as Role)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new challenge (EDITOR/ADMIN)' })
  async create(
    @Body() dto: CreateChallengeDto,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.create(dto, user.id);
    return { data: challenge };
  }

  // ─── Update ────────────────────────────────────────────────────
  @Put(':id')
  @UseGuards(JwtAuthGuard, ChallengeAuthorGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a draft challenge' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateChallengeDto,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.update(id, dto, user.id);
    return { data: challenge };
  }

  // ─── Delete ────────────────────────────────────────────────────
  @Delete(':id')
  @UseGuards(JwtAuthGuard, ChallengeAuthorGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a draft/rejected challenge' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.challengesService.delete(id);
  }

  // ─── State Transitions ─────────────────────────────────────────
  @Post(':id/submit')
  @UseGuards(JwtAuthGuard, ChallengeAuthorGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit challenge for review (DRAFT → IN_REVIEW)' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async submitForReview(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.transition(id, 'IN_REVIEW', user.id);
    return { data: challenge };
  }

  @Post(':id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN' as Role)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Review a challenge (ADMIN only)' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async review(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewChallengeDto,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.review(id, dto.action, user.id, dto.feedback);
    return { data: challenge };
  }

  @Post(':id/schedule')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN' as Role)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Schedule an approved challenge (ADMIN only)' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async schedule(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('scheduledFor') scheduledFor: string,
    @CurrentUser() _user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const date = new Date(scheduledFor);
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date for scheduledFor');
    }
    const challenge = await this.challengesService.schedule(id, date);
    return { data: challenge };
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN' as Role)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a scheduled challenge (ADMIN only)' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.transition(id, 'PUBLISHED', user.id);
    return { data: challenge };
  }

  @Post(':id/archive')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN' as Role)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a published challenge (ADMIN only)' })
  @ApiParam({ name: 'id', description: 'Challenge UUID' })
  async archive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const challenge = await this.challengesService.transition(id, 'ARCHIVED', user.id);
    return { data: challenge };
  }
}
