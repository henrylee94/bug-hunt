/**
 * Badge criteria definitions.
 *
 * Each badge has a name (stable identifier) and a check function
 * that evaluates whether a user qualifies. The check is pure —
 * it receives aggregated stats and returns boolean.
 */

export interface BadgeCheckContext {
  totalAttempts: number;
  totalCorrect: number;
  consecutiveCorrect: number; // current streak of correct answers
  currentStreak: number; // days
  longestStreak: number;
  fastestCorrectSeconds: number | null; // null if no correct attempt
}

export interface BadgeCriteria {
  name: string;
  displayName: string;
  description: string;
  criteria: string; // human-readable criteria
  iconUrl: string | null;
  check: (ctx: BadgeCheckContext) => boolean;
}

/**
 * All badge definitions. Order matters for seeding —
 * first-blood should be checked first (easiest to earn).
 */
export const BADGE_DEFINITIONS: BadgeCriteria[] = [
  {
    name: 'first-blood',
    displayName: 'First Blood',
    description: 'Complete your first challenge ever',
    criteria: 'Complete 1 challenge',
    iconUrl: null,
    check: (ctx) => ctx.totalCorrect >= 1,
  },
  {
    name: 'streak-3',
    displayName: '3-Day Streak',
    description: 'Maintain a 3-day streak',
    criteria: 'Achieve a 3-day streak',
    iconUrl: null,
    check: (ctx) => ctx.longestStreak >= 3,
  },
  {
    name: 'streak-7',
    displayName: 'Week Warrior',
    description: 'Maintain a 7-day streak',
    criteria: 'Achieve a 7-day streak',
    iconUrl: null,
    check: (ctx) => ctx.longestStreak >= 7,
  },
  {
    name: 'streak-30',
    displayName: 'Monthly Master',
    description: 'Maintain a 30-day streak',
    criteria: 'Achieve a 30-day streak',
    iconUrl: null,
    check: (ctx) => ctx.longestStreak >= 30,
  },
  {
    name: 'speed-demon',
    displayName: 'Speed Demon',
    description: 'Complete a challenge in under 30 seconds',
    criteria: 'Complete any challenge in under 30 seconds',
    iconUrl: null,
    check: (ctx) => ctx.fastestCorrectSeconds !== null && ctx.fastestCorrectSeconds < 30,
  },
  {
    name: 'perfectionist',
    displayName: 'Perfectionist',
    description: 'Get 10 correct answers in a row',
    criteria: '10 correct answers consecutively',
    iconUrl: null,
    check: (ctx) => ctx.consecutiveCorrect >= 10,
  },
  {
    name: 'scholar',
    displayName: 'Scholar',
    description: 'Complete 50 challenges',
    criteria: 'Complete 50 challenges',
    iconUrl: null,
    check: (ctx) => ctx.totalCorrect >= 50,
  },
  {
    name: 'master',
    displayName: 'Master Debugger',
    description: 'Complete 200 challenges',
    criteria: 'Complete 200 challenges',
    iconUrl: null,
    check: (ctx) => ctx.totalCorrect >= 200,
  },
];
