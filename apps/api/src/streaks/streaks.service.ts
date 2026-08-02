import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Streak } from './entities/streak.entity.js';

@Injectable()
export class StreaksService {
  constructor(
    @InjectRepository(Streak)
    private readonly streakRepo: Repository<Streak>,
  ) {}

  /**
   * Get the current streak for a user.
   * Returns 0 if no streak record exists.
   */
  async getCurrentStreak(userId: string): Promise<number> {
    const streak = await this.streakRepo.findOneBy({ userId });
    return streak?.currentStreak ?? 0;
  }

  /**
   * Get the full streak record for a user.
   */
  async getStreak(userId: string): Promise<Streak | null> {
    return this.streakRepo.findOneBy({ userId });
  }

  /**
   * Increment the streak for a user after a correct attempt.
   *
   * Streak logic (UTC calendar days):
   * - If no streak record exists, create one with currentStreak = 1
   * - If last attempt was yesterday (UTC), increment streak
   * - If last attempt was today (UTC), streak stays the same (idempotent)
   * - If last attempt was older than yesterday, reset streak to 1
   * - Updates longestStreak if current exceeds it
   *
   * @param attemptDate - The UTC date of the attempt (YYYY-MM-DD string or Date)
   */
  async incrementStreak(userId: string, attemptDate: Date): Promise<Streak> {
    const todayStr = this.toDateStr(attemptDate);

    let streak = await this.streakRepo.findOneBy({ userId });

    if (!streak) {
      // First correct attempt — create streak record
      streak = this.streakRepo.create({
        userId,
        currentStreak: 1,
        longestStreak: 1,
        lastAttemptDate: todayStr,
      });
      return this.streakRepo.save(streak);
    }

    const lastDate = streak.lastAttemptDate;

    if (!lastDate) {
      // No previous attempt date — start streak
      streak.currentStreak = 1;
      streak.longestStreak = Math.max(streak.longestStreak, 1);
      streak.lastAttemptDate = todayStr;
      return this.streakRepo.save(streak);
    }

    const lastDateStr = typeof lastDate === 'string' ? lastDate : this.toDateStr(new Date(lastDate));

    if (lastDateStr === todayStr) {
      // Same day — streak already counted, idempotent
      return streak;
    }

    const yesterdayStr = this.getYesterdayStr(attemptDate);

    if (lastDateStr === yesterdayStr) {
      // Consecutive day — increment
      streak.currentStreak += 1;
      streak.longestStreak = Math.max(streak.longestStreak, streak.currentStreak);
      streak.lastAttemptDate = todayStr;
    } else {
      // Gap — reset streak to 1
      streak.currentStreak = 1;
      streak.lastAttemptDate = todayStr;
    }

    return this.streakRepo.save(streak);
  }

  /**
   * Reset a user's streak to 0 (after an incorrect attempt).
   */
  async resetStreak(userId: string): Promise<void> {
    const streak = await this.streakRepo.findOneBy({ userId });
    if (streak) {
      streak.currentStreak = 0;
      streak.lastAttemptDate = null;
      await this.streakRepo.save(streak);
    }
  }

  /**
   * Convert a Date to UTC YYYY-MM-DD string.
   */
  private toDateStr(date: Date): string {
    return date.toISOString().split('T')[0]!;
  }

  /**
   * Get yesterday's date as YYYY-MM-DD string (UTC).
   */
  private getYesterdayStr(date: Date): string {
    const yesterday = new Date(date);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    return this.toDateStr(yesterday);
  }
}
