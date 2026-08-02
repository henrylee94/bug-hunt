import { describe, it, expect, beforeEach } from 'vitest';
import { ScoringService } from './scoring.service.js';
import { SCORE_INCORRECT } from './scoring.constants.js';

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
      });

      expect(result.base).toBe(SCORE_INCORRECT);
      expect(result.timeBonus).toBe(0);
      expect(result.streakBonus).toBe(0);
      expect(result.total).toBe(0);
    });

    it('should return 0 for incorrect answer regardless of first attempt', () => {
      const result = service.calculateScore({
        isCorrect: false,
        isFirstAttempt: true,
      });

      expect(result.total).toBe(0);
    });

    // ─── Correct answers — First attempt ──────────────────────────
    it('should return 120 for correct first attempt (100 + 20 bonus)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        isFirstAttempt: true,
      });

      expect(result.base).toBe(100);
      expect(result.timeBonus).toBe(0);
      expect(result.streakBonus).toBe(20);
      expect(result.difficultyMultiplier).toBe(1.0);
      expect(result.total).toBe(120);
    });

    it('should return 100 for correct non-first attempt (no bonus)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        isFirstAttempt: false,
      });

      expect(result.base).toBe(100);
      expect(result.timeBonus).toBe(0);
      expect(result.streakBonus).toBe(0);
      expect(result.difficultyMultiplier).toBe(1.0);
      expect(result.total).toBe(100);
    });

    // ─── Defaults ─────────────────────────────────────────────────
    it('should default isFirstAttempt to true', () => {
      const result = service.calculateScore({
        isCorrect: true,
      });

      expect(result.streakBonus).toBe(20);
      expect(result.total).toBe(120);
    });

    // ─── V1 constants ─────────────────────────────────────────────
    it('should always use timeBonus=0 (V1: no time bonus)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        isFirstAttempt: true,
      });

      expect(result.timeBonus).toBe(0);
    });

    it('should always use difficultyMultiplier=1.0 (V1: no multiplier)', () => {
      const result = service.calculateScore({
        isCorrect: true,
        isFirstAttempt: true,
      });

      expect(result.difficultyMultiplier).toBe(1.0);
    });

    // ─── Edge cases ───────────────────────────────────────────────
    it('should return correct breakdown structure', () => {
      const result = service.calculateScore({
        isCorrect: true,
        isFirstAttempt: true,
      });

      expect(result).toHaveProperty('base');
      expect(result).toHaveProperty('timeBonus');
      expect(result).toHaveProperty('streakBonus');
      expect(result).toHaveProperty('difficultyMultiplier');
      expect(result).toHaveProperty('total');
      expect(typeof result.base).toBe('number');
      expect(typeof result.total).toBe('number');
    });

    it('should have all zeros for incorrect answer breakdown', () => {
      const result = service.calculateScore({
        isCorrect: false,
      });

      expect(result.base).toBe(0);
      expect(result.timeBonus).toBe(0);
      expect(result.streakBonus).toBe(0);
      expect(result.difficultyMultiplier).toBe(1.0);
      expect(result.total).toBe(0);
    });

    // ─── Score ranges ─────────────────────────────────────────────
    it('should return scores in valid range [0, 120]', () => {
      const correctFirst = service.calculateScore({ isCorrect: true, isFirstAttempt: true });
      const correctRetry = service.calculateScore({ isCorrect: true, isFirstAttempt: false });
      const incorrect = service.calculateScore({ isCorrect: false });

      expect(correctFirst.total).toBeGreaterThanOrEqual(0);
      expect(correctFirst.total).toBeLessThanOrEqual(120);
      expect(correctRetry.total).toBeGreaterThanOrEqual(0);
      expect(correctRetry.total).toBeLessThanOrEqual(120);
      expect(incorrect.total).toBe(0);
    });

    it('should ensure first attempt always scores higher than retry', () => {
      const first = service.calculateScore({ isCorrect: true, isFirstAttempt: true });
      const retry = service.calculateScore({ isCorrect: true, isFirstAttempt: false });

      expect(first.total).toBeGreaterThan(retry.total);
    });

    // ─── Boundary values ──────────────────────────────────────────
    it('should handle isFirstAttempt=undefined as true', () => {
      const result = service.calculateScore({
        isCorrect: true,
        isFirstAttempt: undefined,
      });

      expect(result.streakBonus).toBe(20);
      expect(result.total).toBe(120);
    });
  });
});
