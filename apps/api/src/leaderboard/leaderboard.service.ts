import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { User } from '../users/entities/user.entity.js';
import type {
  LeaderboardEntry,
  LeaderboardPeriod,
  LeaderboardResponse,
  UserRank,
} from '@bug-hunt/contracts';

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectRepository(Attempt)
    private readonly attemptRepo: Repository<Attempt>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Get weekly leaderboard — scores from the last 7 days.
   */
  async getWeeklyTop(limit: number, offset: number): Promise<LeaderboardResponse> {
    return this.getLeaderboard('weekly', limit, offset);
  }

  /**
   * Get all-time leaderboard — cumulative scores.
   */
  async getAllTimeTop(limit: number, offset: number): Promise<LeaderboardResponse> {
    return this.getLeaderboard('all-time', limit, offset);
  }

  /**
   * Get a specific user's rank in the leaderboard.
   */
  async getUserRank(userId: string, period: LeaderboardPeriod): Promise<UserRank> {
    const weekAgo = this.getWeekAgoDate();

    // Get this user's stats
    const userStats = await this.getUserScore(userId, period, weekAgo);

    // Count how many users have a higher total score (for rank)
    const rankQuery = this.attemptRepo
      .createQueryBuilder('a')
      .select('a.user_id', 'userId')
      .addSelect('SUM(a.score)', 'totalScore')
      .where('a.user_id IS NOT NULL')
      .andWhere('a.is_guest = false');

    if (period === 'weekly') {
      rankQuery.andWhere('a.created_at >= :weekAgo', { weekAgo });
    }

    const rankedUsers = await rankQuery
      .groupBy('a.user_id')
      .having('SUM(a.score) > :userScore', { userScore: userStats.totalScore })
      .getRawMany();

    return {
      rank: rankedUsers.length + 1,
      totalScore: userStats.totalScore,
      challengesCompleted: userStats.challengesCompleted,
      period,
    };
  }

  // ─── Helpers ────────────────────────────────────────────────────

  private async getLeaderboard(
    period: LeaderboardPeriod,
    limit: number,
    offset: number,
  ): Promise<LeaderboardResponse> {
    const weekAgo = this.getWeekAgoDate();

    const query = this.attemptRepo
      .createQueryBuilder('a')
      .select('a.user_id', 'userId')
      .addSelect('SUM(a.score)', 'totalScore')
      .addSelect('COUNT(CASE WHEN a.is_correct = true THEN 1 END)', 'challengesCompleted')
      .where('a.user_id IS NOT NULL')
      .andWhere('a.is_guest = false');

    if (period === 'weekly') {
      query.andWhere('a.created_at >= :weekAgo', { weekAgo });
    }

    // Get total count for pagination
    const countQuery = query.clone();
    const totalResult = await countQuery
      .groupBy('a.user_id')
      .getRawMany();
    const total = totalResult.length;

    // Get paginated results
    const rawEntries = await query
      .groupBy('a.user_id')
      .orderBy('"totalScore"', 'DESC')
      .addOrderBy('"challengesCompleted"', 'DESC')
      .limit(limit)
      .offset(offset)
      .getRawMany();

    // Enrich with user display info (batch lookup to avoid N+1)
    const userIds = rawEntries.map((r) => r.userId);
    const users = userIds.length > 0
      ? await this.userRepo
          .createQueryBuilder('u')
          .select(['u.id', 'u.displayName', 'u.avatarUrl'])
          .where('u.id IN (:...userIds)', { userIds })
          .getMany()
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const entries: LeaderboardEntry[] = [];
    for (let i = 0; i < rawEntries.length; i++) {
      const raw = rawEntries[i]!;
      const user = userMap.get(raw.userId);
      if (!user) continue;

      entries.push({
        rank: offset + i + 1,
        userId: raw.userId,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        totalScore: parseInt(raw.totalScore, 10),
        challengesCompleted: parseInt(raw.challengesCompleted, 10),
      });
    }

    return { period, entries, total };
  }

  private async getUserScore(
    userId: string,
    period: LeaderboardPeriod,
    weekAgo: Date,
  ): Promise<{ totalScore: number; challengesCompleted: number }> {
    const query = this.attemptRepo
      .createQueryBuilder('a')
      .select('SUM(a.score)', 'totalScore')
      .addSelect('COUNT(CASE WHEN a.is_correct = true THEN 1 END)', 'challengesCompleted')
      .where('a.user_id = :userId', { userId });

    if (period === 'weekly') {
      query.andWhere('a.created_at >= :weekAgo', { weekAgo });
    }

    const result = await query.getRawOne();

    return {
      totalScore: parseInt(result?.totalScore ?? '0', 10),
      challengesCompleted: parseInt(result?.challengesCompleted ?? '0', 10),
    };
  }

  private getWeekAgoDate(): Date {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - 7);
    return d;
  }
}
