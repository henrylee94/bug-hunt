import {
  Controller,
  Get,
  Patch,
  Post,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { AdminService } from './admin.service.js';
import { AdminGuard } from './guards/admin.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { AuditAction } from '../audit/decorators/audit-action.decorator.js';
import type { JwtUser } from '../auth/strategies/jwt.strategy.js';
import type {
  ApiResponse as ApiEnvelope,
  AdminStats,
  UserPublic,
  ChallengePublic,
  PaginatedResponse,
  Role,
} from '@bug-hunt/contracts';

class UpdateRoleDto {
  @IsIn(['MEMBER', 'EDITOR', 'ADMIN'])
  role!: Role;
}

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({
    summary: 'Get platform statistics',
    description:
      'Returns aggregated platform statistics for the admin dashboard.',
  })
  async getStats(): Promise<ApiEnvelope<AdminStats>> {
    const stats = await this.adminService.getStats();
    return { data: stats };
  }

  @Get('users')
  @ApiOperation({
    summary: 'List all users',
    description: 'Returns paginated list of all users. Admin-only.',
  })
  async listUsers(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<ApiEnvelope<PaginatedResponse<UserPublic>>> {
    const result = await this.adminService.listUsers(
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
    );
    return { data: result };
  }

  @Patch('users/:id/role')
  @AuditAction('admin.user.role_change')
  @ApiOperation({
    summary: 'Update user role',
    description: 'Changes a user\'s role. Admin-only.',
  })
  async updateUserRole(
    @Param('id') id: string,
    @Body() body: UpdateRoleDto,
    @CurrentUser() admin: JwtUser,
  ): Promise<ApiEnvelope<UserPublic>> {
    const result = await this.adminService.updateUserRole(
      id,
      body.role,
      admin.id,
    );
    return { data: result };
  }

  @Post('challenges/:id/force-publish')
  @AuditAction('admin.challenge.force_publish')
  @ApiOperation({
    summary: 'Force publish a challenge',
    description:
      'Immediately publishes a challenge regardless of its current state. Admin-only.',
  })
  async forcePublish(
    @Param('id') id: string,
    @CurrentUser() admin: JwtUser,
  ): Promise<ApiEnvelope<ChallengePublic>> {
    const result = await this.adminService.forcePublish(id, admin.id);
    return { data: result };
  }
}
