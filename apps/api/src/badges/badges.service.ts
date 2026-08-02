import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Badge } from './entities/badge.entity.js';
import { UserBadge } from './entities/user-badge.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { Streak } from '../streaks/entities/streak.entity.js';
import { BADGE_DEFINITIONS, type BadgeCheckContext } from './badge-criteria.js';
import type { BadgePublic, UserBadgePublic } from '@bug-hunt/contracts';

@Injectable()
export class BadgesService {
  private readonly logger = new Logger(BadgesService.name);

  constructor(
    @InjectRepository(Badge)
    private readonly badgeRepo: Repository<Badge>,
    @InjectRepository(UserBadge)
    private readonly userBadgeRepo: Repository<UserBadge>,
    @InjectRepository(Attempt)
    private readonly attemptRepo: Repository<Attempt>,
    @InjectRepository(Streak)
    private readonly streakRepo: Repository<Streak>,
  ) {}

  /**
   * Get all available badges.
   */
  async getAllBadges(): Promise<BadgePublic[]> {
    const badges = await this.badgeRepo.find({ order: { name: 'ASC' } });
    return badges.map((b) => this.toPublic(b));
  }

  /**
   * Get badges earned by a specific user.
   */
  async getUserBadges(userId: string): Promise<UserBadgePublic[]> {
    const userBadges = await this.userBadgeRepo.find({
      where: { userId },
      relations: { badge: true },
      order: { awardedAt: 'DESC' },
    });

    return userBadges.map((ub) => ({
      badge: this.toPublic(ub.badge),
      awardedAt: ub.awardedAt.toISOString(),
    }));
  }

  /**
   * Check and award any badges the user has earned but not yet received.
   * Called after each attempt submission.
   * Returns newly awarded badges (idempotent — already-awarded badges are skipped).
   */
  async checkAndAwardBadges(userId: string): Promise<BadgePublic[]> {
    const ctx = await this.buildCheckContext(userId);
    const earnedBadges: BadgePublic[] = [];

    for (const definition of BADGE_DEFINITIONS) {
      if (!definition.check(ctx)) continue;

      // Find the badge entity by name
      const badge = await this.badgeRepo.findOneBy({ name: definition.name });
      if (!badge) {
        this.logger.warn(`Badge "${definition.name}" not found in database — run seed first`);
        continue;
      }

      // Check if user already has this badge (idempotent)
      const existing = await this.userBadgeRepo.findOneBy({
        userId,
        badgeId: badge.id,
      });
      if (existing) continue;

      // Award the badge
      const userBadge = this.userBadgeRepo.create({
        userId,
        badgeId: badge.id,
      });
      await this.userBadgeRepo.save(userBadge);
      earnedBadges.push(this.toPublic(badge));

      this.logger.log(`Badge "${definition.name}" awarded to user ${userId}`);
    }

    return earnedBadges;
  }

  /**
   * Seed badge definitions into the database.
   * Idempotent — skips badges that already exist by name.
   */
  async seedBadges(): Promise<void> {
    for (const definition of BADGE_DEFINITIONS) {
      const existing = await this.badgeRepo.findOneBy({ name: definition.name });
      if (existing) continue;

      const badge = this.badgeRepo.create({
        name: definition.name,
        displayName: definition.displayName,
        description: definition.description,
        iconUrl: definition.iconUrl,
        criteria: definition.criteria,
      });
      await this.badgeRepo.save(badge);
      this.logger.log(`Seeded badge: ${definition.name}`);
    }
  }

  // ─── Helpers ────────────────────────────────────────────────────

  /**
   * Build the context object needed to evaluate badge criteria.
   */
  private async buildCheckContext(userId: string): Promise<BadgeCheckContext> {
    const [totalAttempts, totalCorrect, streak, fastestAttempt] = await Promise.all([
      this.attemptRepo.count({ where: { userId } }),
      this.attemptRepo.count({ where: { userId, isCorrect: true } }),
      this.streakRepo.findOneBy({ userId }),
      this.attemptRepo.findOne({
        where: { userId, isCorrect: true },
        order: { timeTaken: 'ASC' },
      }),
    ]);

    // Calculate consecutive correct (current streak of correct answers from most recent)
    const consecutiveCorrect = await this.getConsecutiveCorrect(userId);

    return {
      totalAttempts,
      totalCorrect,
      consecutiveCorrect,
      currentStreak: streak?.currentStreak ?? 0,
      longestStreak: streak?.longestStreak ?? 0,
      fastestCorrectSeconds: fastestAttempt?.timeTaken ?? null,
    };
  }

  /**
   * Count consecutive correct answers from the most recent attempt backward.
   */
  private async getConsecutiveCorrect(userId: string): Promise<number> {
    const attempts = await this.attemptRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      select: { isCorrect: true },
    });

    let count = 0;
    for (const attempt of attempts) {
      if (!attempt.isCorrect) break;
      count++;
    }
    return count;
  }

  private toPublic(badge: Badge): BadgePublic {
    return {
      id: badge.id,
      name: badge.name,
      displayName: badge.displayName,
      description: badge.description,
      iconUrl: badge.iconUrl,
      criteria: badge.criteria,
    };
  }
}
