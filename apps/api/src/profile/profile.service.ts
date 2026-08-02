import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { Streak } from '../streaks/entities/streak.entity.js';
import { UserBadge } from '../badges/entities/user-badge.entity.js';
import type {
  ProfilePublic,
  ProfileFull,
  ProfileStats,
  BadgePublic,
} from '@bug-hunt/contracts';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Attempt)
    private readonly attemptRepo: Repository<Attempt>,
    @InjectRepository(Streak)
    private readonly streakRepo: Repository<Streak>,
    @InjectRepository(UserBadge)
    private readonly userBadgeRepo: Repository<UserBadge>,
  ) {}

  /**
   * Get the full profile for the authenticated user (private view).
   */
  async getProfile(userId: string): Promise<ProfileFull> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const stats = await this.getStats(userId);
    return {
      ...this.toPublic(user),
      stats,
    };
  }

  /**
   * Update the authenticated user's profile fields.
   */
  async updateProfile(
    userId: string,
    updates: { displayName?: string; bio?: string | null; avatarUrl?: string | null; isPublic?: boolean },
  ): Promise<ProfilePublic> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (updates.displayName !== undefined) user.displayName = updates.displayName;
    if (updates.bio !== undefined) user.bio = updates.bio;
    if (updates.avatarUrl !== undefined) user.avatarUrl = updates.avatarUrl;
    if (updates.isPublic !== undefined) user.isPublic = updates.isPublic;

    await this.userRepo.save(user);
    return this.toPublic(user);
  }

  /**
   * Get the public profile for any user.
   * Returns limited info if profile is private.
   */
  async getPublicProfile(viewerId: string | null, targetUserId: string): Promise<ProfilePublic | ProfileFull> {
    const user = await this.userRepo.findOneBy({ id: targetUserId });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // If profile is private and viewer is not the owner, return limited info
    if (!user.isPublic && viewerId !== targetUserId) {
      return {
        id: user.id,
        displayName: user.displayName,
        bio: null,
        avatarUrl: user.avatarUrl,
        isPublic: false,
        createdAt: user.createdAt.toISOString(),
      };
    }

    const stats = await this.getStats(targetUserId);
    return {
      ...this.toPublic(user),
      stats,
    };
  }

  // ─── Helpers ────────────────────────────────────────────────────

  private async getStats(userId: string): Promise<ProfileStats> {
    const [attemptsCount, correctCount] = await Promise.all([
      this.attemptRepo.count({ where: { userId } }),
      this.attemptRepo.count({ where: { userId, isCorrect: true } }),
    ]);

    const streak = await this.streakRepo.findOneBy({ userId });

    const userBadges = await this.userBadgeRepo.find({
      where: { userId },
      relations: { badge: true },
    });

    const badges: BadgePublic[] = userBadges.map((ub) => ({
      id: ub.badge.id,
      name: ub.badge.name,
      displayName: ub.badge.displayName,
      description: ub.badge.description,
      iconUrl: ub.badge.iconUrl,
      criteria: ub.badge.criteria,
    }));

    const accuracy = attemptsCount > 0 ? Math.round((correctCount / attemptsCount) * 100) : 0;

    return {
      attemptsCount,
      correctCount,
      accuracy,
      currentStreak: streak?.currentStreak ?? 0,
      longestStreak: streak?.longestStreak ?? 0,
      badges,
    };
  }

  private toPublic(user: User): ProfilePublic {
    return {
      id: user.id,
      displayName: user.displayName,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      isPublic: user.isPublic,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
