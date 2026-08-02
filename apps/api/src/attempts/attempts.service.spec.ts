import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { AttemptsService } from './attempts.service.js';

describe('AttemptsService', () => {
  let service: AttemptsService;

  const mockAttemptRepo = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    findAndCount: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
  } as any;

  const mockChallengeRepo = {
    findOneBy: vi.fn(),
  } as any;

  const mockOptionRepo = {
    find: vi.fn(),
  } as any;

  const mockRevisionRepo = {
    findOne: vi.fn(),
  } as any;

  const mockCorrectedCodeRepo = {
    findOne: vi.fn(),
  } as any;

  const mockScoringService = {
    calculateScore: vi.fn().mockReturnValue(100),
  } as any;

  const mockStreaksService = {
    recordAttempt: vi.fn(),
  } as any;

  const mockDataSource = {
    transaction: vi.fn(),
  } as any;

  beforeEach(() => {
    service = new AttemptsService(
      mockAttemptRepo,
      mockChallengeRepo,
      mockOptionRepo,
      mockRevisionRepo,
      mockCorrectedCodeRepo,
      mockScoringService,
      mockStreaksService,
      mockDataSource,
    );
    vi.clearAllMocks();
  });

  describe('findById', () => {
    it('should return an attempt by id', async () => {
      const attempt = { id: 'attempt-1', userId: 'user-1', challengeId: 'ch-1' };
      mockAttemptRepo.findOneBy.mockResolvedValue(attempt);

      const result = await service.findById('attempt-1');

      expect(result).toEqual(attempt);
    });

    it('should return null if not found', async () => {
      mockAttemptRepo.findOneBy.mockResolvedValue(null);

      const result = await service.findById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('createAttempt', () => {
    it('should create a new attempt', async () => {
      mockAttemptRepo.findOne.mockResolvedValue(null); // no existing attempt
      mockChallengeRepo.findOneBy.mockResolvedValue({
        id: 'ch-1',
        state: 'PUBLISHED',
        currentRevisionId: 'rev-1',
      });
      mockRevisionRepo.findOne.mockResolvedValue({
        id: 'rev-1',
        difficulty: 'EASY',
      });
      const now = new Date();
      mockAttemptRepo.create.mockImplementation((data: Record<string, unknown>) => ({
        ...data,
        id: 'attempt-1',
        createdAt: now,
      }));
      mockAttemptRepo.save.mockImplementation((data: Record<string, unknown>) => Promise.resolve({
        ...data,
        id: 'attempt-1',
        createdAt: now,
      }));

      const result = await service.createAttempt('user-1', 'ch-1');

      expect(result).toHaveProperty('id', 'attempt-1');
      expect(result).toHaveProperty('createdAt');
    });

    it('should return existing attempt if already submitted (idempotent)', async () => {
      const now = new Date();
      const existing = { id: 'existing-attempt', userId: 'user-1', challengeId: 'ch-1', createdAt: now };
      mockAttemptRepo.findOne.mockResolvedValue(existing);

      const result = await service.createAttempt('user-1', 'ch-1');

      expect(result).toHaveProperty('id', 'existing-attempt');
    });

    it('should throw NotFoundException if challenge not found', async () => {
      mockAttemptRepo.findOne.mockResolvedValue(null);
      mockChallengeRepo.findOneBy.mockResolvedValue(null);

      await expect(service.createAttempt('user-1', 'nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if challenge not published', async () => {
      mockAttemptRepo.findOne.mockResolvedValue(null);
      mockChallengeRepo.findOneBy.mockResolvedValue({
        id: 'ch-1',
        state: 'DRAFT',
      });

      await expect(service.createAttempt('user-1', 'ch-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getHistory', () => {
    it('should return paginated attempt history', async () => {
      const attempts = [
        { id: 'attempt-1', userId: 'user-1', score: 100, createdAt: new Date() },
      ];
      mockAttemptRepo.findAndCount.mockResolvedValue([attempts, 1]);

      const result = await service.getHistory('user-1', 1, 20);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });
});
