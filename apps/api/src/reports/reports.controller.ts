import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ReportsService } from './reports.service.js';
import { ReportQueryDto } from './dto/report-query.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type {
  Role,
  ApiResponse as ApiEnvelope,
} from '@bug-hunt/contracts';
import type {
  PlatformOverview,
  UserReport,
  ChallengeReport,
} from './reports.service.js';

@ApiTags('reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN' as Role)
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @ApiOperation({
    summary: 'Platform overview report',
    description:
      'Returns aggregated platform analytics including user counts, attempt stats, category breakdowns, and daily trends.',
  })
  async getOverview(
    @Query() _query: ReportQueryDto,
  ): Promise<ApiEnvelope<PlatformOverview>> {
    const result = await this.reportsService.getOverview();
    return { data: result };
  }

  @Get('user/:id')
  @ApiOperation({
    summary: 'User report',
    description:
      'Returns detailed analytics for a specific user — attempt history, accuracy, score, streaks.',
  })
  async getUserReport(
    @Param('id') id: string,
  ): Promise<ApiEnvelope<UserReport>> {
    const result = await this.reportsService.getUserReport(id);
    return { data: result };
  }

  @Get('challenge/:id')
  @ApiOperation({
    summary: 'Challenge report',
    description:
      'Returns detailed analytics for a specific challenge — attempt counts, accuracy, average score, unique players.',
  })
  async getChallengeReport(
    @Param('id') id: string,
  ): Promise<ApiEnvelope<ChallengeReport>> {
    const result = await this.reportsService.getChallengeReport(id);
    return { data: result };
  }
}
