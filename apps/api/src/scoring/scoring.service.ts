import { Injectable } from '@nestjs/common';
import { SCORE_INCORRECT } from './scoring.constants.js';
import type { ScoringBreakdown } from '@bug-hunt/contracts';

/** Base points for a correct answer (matches contracts.SCORE_CORRECT) */
const BASE_POINTS = 100;

/** Bonus for first correct attempt (matches contracts.SCORE_FIRST_ATTEMPT_BONUS) */
const FIRST_ATTEMPT_BONUS = 20;

@Injectable()
export class ScoringService {
  /**
   * Calculate the score for an attempt.
   *
   * V1 Scoring Formula (server-authoritative):
   *   correct:  BASE_POINTS + (firstAttempt ? FIRST_ATTEMPT_BONUS : 0)
   *   incorrect: SCORE_INCORRECT (0)
   *
   * @param isCorrect - Whether the selected option is correct
   * @param isFirstAttempt - Whether this is the user's first attempt on this challenge
   * @returns Scoring breakdown with total and component scores
   */
  calculateScore(params: {
    isCorrect: boolean;
    isFirstAttempt?: boolean;
  }): ScoringBreakdown {
    const { isCorrect, isFirstAttempt = true } = params;

    if (!isCorrect) {
      return {
        base: SCORE_INCORRECT,
        timeBonus: 0,
        streakBonus: 0,
        difficultyMultiplier: 1.0,
        total: SCORE_INCORRECT,
      };
    }

    // V1: Base points + first attempt bonus
    const base = BASE_POINTS;
    const streakBonus = isFirstAttempt ? FIRST_ATTEMPT_BONUS : 0;
    const total = base + streakBonus;

    return {
      base,
      timeBonus: 0, // V1: no time bonus
      streakBonus,
      difficultyMultiplier: 1.0, // V1: no difficulty multiplier
      total,
    };
  }
}
