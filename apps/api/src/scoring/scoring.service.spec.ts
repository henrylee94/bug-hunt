import { describe, it, expect, beforeEach } from 'vitest';
import { ScoringService } from './scoring.service.js';
import {
  BASE_POINTS,
  TIME_BONUS_MAX,
  STREAK_BONUS_MAX,
  DEFAULT_MAX_TIME_SECONDS,
  SCORE_INCORRECT,
  DIFFICULTY_MULTIPLIERS,
} from './scoring.constants.js';

describe('ScoringService', () => {
  let service: ScoringService;

  beforeEach(() => {
    service = new ScoringService();
  });

  describe('calculateScore', () => {
    // ─── Incorrect answers ────────────────────────────────────────
    it('should return 0 for incorrect answer', () => {
      const result = service.calculateScore({
        isCorrect: false,
        timeTaken: 10,
        currentStreak: 5,
        difficulty: 'EASY',
      });

      expect(result.base).toBe(SCORE_INCORRECT);
      expect(result.timeBonus).toBe(0);
      expect(result.streakBonus).toBe(0);
      expect(result.total).toBe(0);
    });

    it('should return 0 for incorrect answer regardless of streak', () => {
      const result = service.calculateScore({
        isCorrect: false,
        timeTaken: 1,
        currentStreak: 100,
        difficulty: 'HARD',
      });

      expect(result.total).toBe(0);
    });

    // ─── Correct answers — EASY (1.0x) ───────────────────────────
    it('should calculate score for instant correct EASY answer with no streak', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 0,
        difficulty: 'EASY',
      });

      // base=100, timeBonus=50, streakBonus=0, multiplier=1.0
      // floor((100 + 50 + 0) * 1.0) = 150
      expect(result.base).toBe(BASE_POINTS);
      expect(result.timeBonus).toBe(TIME_BONUS_MAX);
      expect(result.streakBonus).toBe(0);
      expect(result.difficultyMultiplier).toBe(DIFFICULTY_MULTIPLIERS['EASY']);
      expect(result.total).toBe(150);
    });

    it('should calculate score for slow correct EASY answer with no streak', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: DEFAULT_MAX_TIME_SECONDS, // took full time
        currentStreak: 0,
        difficulty: 'EASY',
      });

      // base=100, timeBonus=0, streakBonus=0, multiplier=1.0
      // floor((100 + 0 + 0) * 1.0) = 100
      expect(result.timeBonus).toBe(0);
      expect(result.total).toBe(100);
    });

    it('should calculate score for correct EASY answer with mid-range time', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 150, // half of maxTime
        currentStreak: 0,
        difficulty: 'EASY',
      });

      // timeBonus = max(0, floor(50 - (150/300)*50)) = max(0, floor(50-25)) = 25
      expect(result.timeBonus).toBe(25);
      expect(result.total).toBe(125); // (100+25+0)*1.0
    });

    // ─── Correct answers with streak ─────────────────────────────
    it('should calculate score with streak bonus', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 3,
        difficulty: 'EASY',
      });

      // streakBonus = min(3*10, 50) = 30
      // total = floor((100 + 50 + 30) * 1.0) = 180
      expect(result.streakBonus).toBe(30);
      expect(result.total).toBe(180);
    });

    it('should cap streak bonus at STREAK_BONUS_MAX', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 10, // 10*10 = 100, but capped at 50
        difficulty: 'EASY',
      });

      expect(result.streakBonus).toBe(STREAK_BONUS_MAX);
      // total = floor((100 + 50 + 50) * 1.0) = 200
      expect(result.total).toBe(200);
    });

    // ─── Difficulty multipliers ──────────────────────────────────
    it('should apply MEDIUM difficulty multiplier (1.5x)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 0,
        difficulty: 'MEDIUM',
      });

      expect(result.difficultyMultiplier).toBe(1.5);
      // floor((100 + 50 + 0) * 1.5) = floor(225) = 225
      expect(result.total).toBe(225);
    });

    it('should apply HARD difficulty multiplier (2.0x)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 0,
        difficulty: 'HARD',
      });

      expect(result.difficultyMultiplier).toBe(2.0);
      // floor((100 + 50 + 0) * 2.0) = 300
      expect(result.total).toBe(300);
    });

    it('should apply EXPERT difficulty multiplier (3.0x)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 0,
        difficulty: 'EXPERT',
      });

      expect(result.difficultyMultiplier).toBe(3.0);
      // floor((100 + 50 + 0) * 3.0) = 450
      expect(result.total).toBe(450);
    });

    it('should default to 1.0 for unknown difficulty', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 0,
        currentStreak: 0,
        difficulty: 'UNKNOWN_DIFF',
      });

      expect(result.difficultyMultiplier).toBe(1.0);
    });

    // ─── Full formula verification ──────────────────────────────
    it('should calculate exact score: HARD, fast, 5-day streak', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 30,
        currentStreak: 5,
        difficulty: 'HARD',
      });

      // base = 100
      // timeBonus = max(0, floor(50 - (30/300)*50)) = max(0, floor(50-5)) = 45
      // streakBonus = min(5*10, 50) = 50
      // multiplier = 2.0
      // total = floor((100 + 45 + 50) * 2.0) = floor(390) = 390
      expect(result.base).toBe(100);
      expect(result.timeBonus).toBe(45);
      expect(result.streakBonus).toBe(50);
      expect(result.difficultyMultiplier).toBe(2.0);
      expect(result.total).toBe(390);
    });

    it('should handle custom maxTime parameter', () => {
      const result = service.calculateScore({
        isCorrect: true,
        timeTaken: 60,
        maxTime: 120,
        currentStreak: 0,
        difficulty: 'EASY',
      });

      // timeBonus = max(0, floor(50 - (60/120)*50)) = max(0, floor(25)) = 25
      expect(result.timeBonus).toBe(25);
      expect(result.total).toBe(125); // (100+25+0)*1.0
    });
  });
});
