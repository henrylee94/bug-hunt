import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Challenge } from '../challenges/entities/challenge.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type {
  AdminStats,
  UserPublic,
  ChallengePublic,
  PaginatedResponse,
  Role,
} from '@bug-hunt/contracts';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Challenge)
    private readonly challengeRepo: Repository<Challenge>,
    @InjectRepository(Attempt)
    private readonly attemptRepo: Repository<Attempt>,
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Platform-wide stats for the admin dashboard.
   */
  async getStats(): Promise<AdminStats> {
    const weekAgo = new Date();
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);

    const [
      totalUsers,
      totalChallenges,
      publishedChallenges,
      totalAttempts,
      correctAttempts,
      activeUsersResult,
      auditLogEntries,
    ] = await Promise.all([
      this.userRepo.count(),
      this.challengeRepo.count(),
      this.challengeRepo.count({ where: { state: 'PUBLISHED' as any } }),
      this.attemptRepo.count(),
      this.attemptRepo.count({ where: { isCorrect: true } }),
      this.attemptRepo
        .createQueryBuilder('a')
        .select('COUNT(DISTINCT a.user_id)', 'count')
        .where('a.user_id IS NOT NULL')
        .andWhere('a.created_at >= :weekAgo', { weekAgo })
        .getRawOne(),
      this.auditRepo.count(),
    ]);

    return {
      totalUsers,
      totalChallenges,
      publishedChallenges,
      totalAttempts,
      correctAttempts,
      activeUsersLast7Days: parseInt(activeUsersResult?.count ?? '0', 10),
      openReports: 0, // Report entity not yet created; placeholder
      auditLogEntries,
    };
  }

  /**
   * List all users with pagination. Admin-only.
   */
  async listUsers(
    limit: number,
    offset: number,
  ): Promise<PaginatedResponse<UserPublic>> {
    const [users, total] = await this.userRepo.findAndCount({
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return {
      data: users.map((u) => ({
        id: u.id,
        email: u.email,
        role: u.role,
        emailVerified: u.emailVerified,
        createdAt: u.createdAt.toISOString(),
      })),
      meta: {
        total,
        page: Math.floor(offset / limit) + 1,
        pageSize: limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update a user's role. Admin-only. Creates audit log entry.
   */
  async updateUserRole(
    userId: string,
    newRole: Role,
    adminId: string,
  ): Promise<UserPublic> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldRole = user.role;
    user.role = newRole;
    const saved = await this.userRepo.save(user);

    // Audit the role change
    await this.auditService.logAction({
      actorId: adminId,
      action: 'admin.user.role_change',
      entityType: 'user',
      entityId: userId,
      before: { role: oldRole },
      after: { role: newRole },
      ipAddress: null,
      userAgent: null,
    });

    return {
      id: saved.id,
      email: saved.email,
      role: saved.role,
      emailVerified: saved.emailVerified,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  /**
   * Force-publish a challenge. Sets state to PUBLISHED and publishedAt to now.
   * Admin-only. Creates audit log entry.
   */
  async forcePublish(
    challengeId: string,
    adminId: string,
  ): Promise<ChallengePublic> {
    const challenge = await this.challengeRepo.findOneBy({ id: challengeId });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    if (challenge.state === 'PUBLISHED' as any) {
      throw new BadRequestException('Challenge is already published');
    }

    const oldState = challenge.state;
    challenge.state = 'PUBLISHED' as any;
    challenge.publishedAt = new Date();
    const saved = await this.challengeRepo.save(challenge);

    // Audit the force publish
    await this.auditService.logAction({
      actorId: adminId,
      action: 'admin.challenge.force_publish',
      entityType: 'challenge',
      entityId: challengeId,
      before: { state: oldState, publishedAt: null },
      after: { state: 'PUBLISHED', publishedAt: saved.publishedAt?.toISOString() },
      ipAddress: null,
      userAgent: null,
    });

    return this.toChallengePublic(saved);
  }

  private toChallengePublic(c: Challenge): ChallengePublic {
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      summary: c.summary,
      difficulty: c.difficulty,
      state: c.state,
      authorId: c.authorId,
      reviewerId: c.reviewerId,
      currentRevisionId: c.currentRevisionId,
      categoryId: c.categoryId,
      publishedAt: c.publishedAt?.toISOString() ?? null,
      scheduledFor: c.scheduledFor?.toISOString() ?? null,
      revisionNumber: c.revisionNumber,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    };
  }
}
