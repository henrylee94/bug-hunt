import { Injectable } from '@nestjs/common';
import {
  BASE_POINTS,
  TIME_BONUS_MAX,
  STREAK_BONUS_PER_DAY,
  STREAK_BONUS_MAX,
  DEFAULT_MAX_TIME_SECONDS,
  SCORE_INCORRECT,
  DIFFICULTY_MULTIPLIERS,
} from './scoring.constants.js';
import type { ScoringBreakdown } from '@bug-hunt/contracts';

@Injectable()
export class ScoringService {
  /**
   * Calculate the score for an attempt.
   *
   * @param isCorrect - Whether the selected option is correct
   * @param timeTaken - Time taken in seconds
   * @param maxTime - Maximum allowed time in seconds (default 300)
   * @param currentStreak - User's current streak before this attempt
   * @param difficulty - Challenge difficulty level
   * @returns Scoring breakdown with total and component scores
   */
  calculateScore(params: {
    isCorrect: boolean;
    timeTaken: number;
    maxTime?: number;
    currentStreak: number;
    difficulty: string;
  }): ScoringBreakdown {
    const { isCorrect, timeTaken, maxTime = DEFAULT_MAX_TIME_SECONDS, currentStreak, difficulty } = params;

    if (!isCorrect) {
      return {
        base: SCORE_INCORRECT,
        timeBonus: 0,
        streakBonus: 0,
        difficultyMultiplier: DIFFICULTY_MULTIPLIERS[difficulty] ?? 1.0,
        total: SCORE_INCORRECT,
      };
    }

    // Base points for correct answer
    const base = BASE_POINTS;

    // Time bonus: faster = more points, linear decay from TIME_BONUS_MAX to 0
    const timeBonus = Math.max(
      0,
      Math.floor(TIME_BONUS_MAX - (timeTaken / maxTime) * TIME_BONUS_MAX),
    );

    // Streak bonus: currentStreak * STREAK_BONUS_PER_DAY, capped at STREAK_BONUS_MAX
    const streakBonus = Math.min(
      currentStreak * STREAK_BONUS_PER_DAY,
      STREAK_BONUS_MAX,
    );

    // Difficulty multiplier
    const difficultyMultiplier = DIFFICULTY_MULTIPLIERS[difficulty] ?? 1.0;

    // Final score
    const total = Math.floor((base + timeBonus + streakBonus) * difficultyMultiplier);

    return {
      base,
      timeBonus,
      streakBonus,
      difficultyMultiplier,
      total,
    };
  }
}
