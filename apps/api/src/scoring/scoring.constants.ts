/**
 * Scoring constants for Bug Hunt game mechanics.
 *
 * Formula: floor((base + timeBonus + streakBonus) * difficultyMultiplier)
 *
 * - Base: fixed points for a correct answer
 * - Time bonus: rewards faster answers (diminishes with time taken)
 * - Streak bonus: rewards consecutive daily correct answers
 * - Difficulty multiplier: scales score by challenge difficulty
 */

/** Base points awarded for a correct answer */
export const BASE_POINTS = 100;

/** Maximum time bonus achievable (for instant answers) */
export const TIME_BONUS_MAX = 50;

/** Points per consecutive streak day (capped at STREAK_BONUS_MAX) */
export const STREAK_BONUS_PER_DAY = 10;

/** Maximum streak bonus points */
export const STREAK_BONUS_MAX = 50;

/** Default maximum time for a challenge in seconds (used for time bonus calc) */
export const DEFAULT_MAX_TIME_SECONDS = 300; // 5 minutes

/** Score for an incorrect answer */
export const SCORE_INCORRECT = 0;

/** Difficulty multipliers applied to the combined score */
export const DIFFICULTY_MULTIPLIERS: Record<string, number> = {
  EASY: 1.0,
  MEDIUM: 1.5,
  HARD: 2.0,
  EXPERT: 3.0,
} as const;
