import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { Challenge } from '../challenges/entities/challenge.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';

export interface PlatformOverview {
  totalUsers: number;
  totalChallenges: number;
  publishedChallenges: number;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  averageScore: number;
  activeUsersLast7Days: number;
  activeUsersLast30Days: number;
  topCategories: Array<{ category: string; attempts: number; accuracy: number }>;
  dailyAttempts: Array<{ date: string; attempts: number; correct: number }>;
}

export interface UserReport {
  userId: string;
  displayName: string;
  email: string;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  totalScore: number;
  currentStreak: number;
  longestStreak: number;
  averageTimeTaken: number;
  challengeHistory: Array<{
    challengeId: string;
    title: string;
    isCorrect: boolean;
    score: number;
    attemptedAt: string;
  }>;
}

export interface ChallengeReport {
  challengeId: string;
  slug: string;
  title: string;
  difficulty: string;
  state: string;
  publishedAt: string | null;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  averageScore: number;
  averageTimeTaken: number;
  uniquePlayers: number;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Challenge)
    private readonly challengeRepo: Repository<Challenge>,
    @InjectRepository(Attempt)
    private readonly attemptRepo: Repository<Attempt>,
    @InjectRepository(AuditLog)
    _auditRepo: Repository<AuditLog>,
  ) {}

  /**
   * Platform-wide overview analytics.
   */
  async getOverview(): Promise<PlatformOverview> {
    const weekAgo = new Date();
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);

    const monthAgo = new Date();
    monthAgo.setUTCDate(monthAgo.getUTCDate() - 30);

    const [
      totalUsers,
      totalChallenges,
      publishedChallenges,
      attemptStats,
      activeWeek,
      activeMonth,
      topCategories,
      dailyAttempts,
    ] = await Promise.all([
      this.userRepo.count(),
      this.challengeRepo.count(),
      this.challengeRepo.count({ where: { state: 'PUBLISHED' as any } }),
      this.attemptRepo
        .createQueryBuilder('a')
        .select('COUNT(*)', 'total')
        .addSelect(
          'COUNT(CASE WHEN a.is_correct = true THEN 1 END)',
          'correct',
        )
        .addSelect('AVG(a.score)', 'avgScore')
        .getRawOne(),
      this.attemptRepo
        .createQueryBuilder('a')
        .select('COUNT(DISTINCT a.user_id)', 'count')
        .where('a.user_id IS NOT NULL')
        .andWhere('a.created_at >= :weekAgo', { weekAgo })
        .getRawOne(),
      this.attemptRepo
        .createQueryBuilder('a')
        .select('COUNT(DISTINCT a.user_id)', 'count')
        .where('a.user_id IS NOT NULL')
        .andWhere('a.created_at >= :monthAgo', { monthAgo })
        .getRawOne(),
      this.getTopCategories(),
      this.getDailyAttempts(14),
    ]);

    const totalAttempts = parseInt(attemptStats?.total ?? '0', 10);
    const correctAttempts = parseInt(attemptStats?.correct ?? '0', 10);

    return {
      totalUsers,
      totalChallenges,
      publishedChallenges,
      totalAttempts,
      correctAttempts,
      accuracy: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 10000) / 100 : 0,
      averageScore: Math.round(parseFloat(attemptStats?.avgScore ?? '0') * 100) / 100,
      activeUsersLast7Days: parseInt(activeWeek?.count ?? '0', 10),
      activeUsersLast30Days: parseInt(activeMonth?.count ?? '0', 10),
      topCategories,
      dailyAttempts,
    };
  }

  /**
   * User-specific report — all stats for a single user.
   */
  async getUserReport(userId: string): Promise<UserReport> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const attemptStats = await this.attemptRepo
      .createQueryBuilder('a')
      .select('COUNT(*)', 'total')
      .addSelect(
        'COUNT(CASE WHEN a.is_correct = true THEN 1 END)',
        'correct',
      )
      .addSelect('SUM(a.score)', 'totalScore')
      .addSelect('AVG(a.time_taken)', 'avgTime')
      .where('a.user_id = :userId', { userId })
      .getRawOne();

    const streakResult = await this.userRepo.manager
      .createQueryBuilder()
      .select('s.current_streak', 'currentStreak')
      .addSelect('s.longest_streak', 'longestStreak')
      .from('streaks', 's')
      .where('s.user_id = :userId', { userId })
      .getRawOne();

    const recentAttempts = await this.attemptRepo
      .createQueryBuilder('a')
      .select([
        'a.challenge_id AS "challengeId"',
        'c.title AS title',
        'a.is_correct AS "isCorrect"',
        'a.score AS score',
        'a.created_at AS "attemptedAt"',
      ])
      .leftJoin('challenges', 'c', 'c.id = a.challenge_id')
      .where('a.user_id = :userId', { userId })
      .orderBy('a.created_at', 'DESC')
      .limit(50)
      .getRawMany();

    const totalAttempts = parseInt(attemptStats?.total ?? '0', 10);
    const correctAttempts = parseInt(attemptStats?.correct ?? '0', 10);

    return {
      userId: user.id,
      displayName: user.displayName,
      email: user.email,
      totalAttempts,
      correctAttempts,
      accuracy: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 10000) / 100 : 0,
      totalScore: parseInt(attemptStats?.totalScore ?? '0', 10),
      currentStreak: parseInt(streakResult?.currentStreak ?? '0', 10),
      longestStreak: parseInt(streakResult?.longestStreak ?? '0', 10),
      averageTimeTaken: Math.round(parseFloat(attemptStats?.avgTime ?? '0')),
      challengeHistory: recentAttempts.map((r: any) => ({
        challengeId: r.challengeId,
        title: r.title ?? 'Unknown',
        isCorrect: r.isCorrect,
        score: parseInt(r.score, 10),
        attemptedAt: new Date(r.attemptedAt).toISOString(),
      })),
    };
  }

  /**
   * Challenge-specific analytics — attempt stats for a single challenge.
   */
  async getChallengeReport(challengeId: string): Promise<ChallengeReport> {
    const challenge = await this.challengeRepo.findOneBy({ id: challengeId });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    const stats = await this.attemptRepo
      .createQueryBuilder('a')
      .select('COUNT(*)', 'total')
      .addSelect(
        'COUNT(CASE WHEN a.is_correct = true THEN 1 END)',
        'correct',
      )
      .addSelect('AVG(a.score)', 'avgScore')
      .addSelect('AVG(a.time_taken)', 'avgTime')
      .addSelect('COUNT(DISTINCT a.user_id)', 'uniquePlayers')
      .where('a.challenge_id = :challengeId', { challengeId })
      .getRawOne();

    const totalAttempts = parseInt(stats?.total ?? '0', 10);
    const correctAttempts = parseInt(stats?.correct ?? '0', 10);

    return {
      challengeId: challenge.id,
      slug: challenge.slug,
      title: challenge.title,
      difficulty: challenge.difficulty,
      state: challenge.state,
      publishedAt: challenge.publishedAt?.toISOString() ?? null,
      totalAttempts,
      correctAttempts,
      accuracy: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 10000) / 100 : 0,
      averageScore: Math.round(parseFloat(stats?.avgScore ?? '0') * 100) / 100,
      averageTimeTaken: Math.round(parseFloat(stats?.avgTime ?? '0')),
      uniquePlayers: parseInt(stats?.uniquePlayers ?? '0', 10),
    };
  }

  // ─── Private helpers ─────────────────────────────────────────

  private async getTopCategories(): Promise<
    Array<{ category: string; attempts: number; accuracy: number }>
  > {
    const rows = await this.attemptRepo
      .createQueryBuilder('a')
      .select('cat.name', 'category')
      .addSelect('COUNT(*)', 'attempts')
      .addSelect(
        'ROUND(COUNT(CASE WHEN a.is_correct = true THEN 1 END)::numeric / NULLIF(COUNT(*), 0) * 100, 2)',
        'accuracy',
      )
      .leftJoin('challenges', 'c', 'c.id = a.challenge_id')
      .leftJoin('challenge_revisions', 'cr', 'cr.id = c.current_revision_id')
      .leftJoin('categories', 'cat', 'cat.id = cr.category_id')
      .where('cat.name IS NOT NULL')
      .groupBy('cat.name')
      .orderBy('COUNT(*)', 'DESC')
      .limit(10)
      .getRawMany();

    return rows.map((r: any) => ({
      category: r.category,
      attempts: parseInt(r.attempts, 10),
      accuracy: parseFloat(r.accuracy ?? '0'),
    }));
  }

  private async getDailyAttempts(
    days: number,
  ): Promise<Array<{ date: string; attempts: number; correct: number }>> {
    const startDate = new Date();
    startDate.setUTCDate(startDate.getUTCDate() - days);

    const rows = await this.attemptRepo
      .createQueryBuilder('a')
      .select("TO_CHAR(a.created_at, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(*)', 'attempts')
      .addSelect(
        'COUNT(CASE WHEN a.is_correct = true THEN 1 END)',
        'correct',
      )
      .where('a.created_at >= :startDate', { startDate })
      .groupBy("TO_CHAR(a.created_at, 'YYYY-MM-DD')")
      .orderBy("TO_CHAR(a.created_at, 'YYYY-MM-DD')", 'ASC')
      .getRawMany();

    return rows.map((r: any) => ({
      date: r.date,
      attempts: parseInt(r.attempts, 10),
      correct: parseInt(r.correct, 10),
    }));
  }
}
