import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Attempt } from './entities/attempt.entity.js';
import { Challenge } from '../challenges/entities/challenge.entity.js';
import { ChallengeOption } from '../challenges/entities/challenge-option.entity.js';
import { ChallengeRevision } from '../challenges/entities/challenge-revision.entity.js';
import { ChallengeCorrectedCode } from '../challenges/entities/challenge-corrected-code.entity.js';
import { ScoringService } from '../scoring/scoring.service.js';
import { StreaksService } from '../streaks/streaks.service.js';
import type { AttemptResult, AttemptPublic, ScoringBreakdown } from '@bug-hunt/contracts';

@Injectable()
export class AttemptsService {
  constructor(
    @InjectRepository(Attempt)
    private readonly attemptRepo: Repository<Attempt>,
    @InjectRepository(Challenge)
    private readonly challengeRepo: Repository<Challenge>,
    @InjectRepository(ChallengeOption)
    private readonly optionRepo: Repository<ChallengeOption>,
    @InjectRepository(ChallengeRevision)
    private readonly revisionRepo: Repository<ChallengeRevision>,
    @InjectRepository(ChallengeCorrectedCode)
    private readonly correctedCodeRepo: Repository<ChallengeCorrectedCode>,
    private readonly scoringService: ScoringService,
    private readonly streaksService: StreaksService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Find an attempt by ID.
   */
  async findById(id: string): Promise<Attempt | null> {
    return this.attemptRepo.findOneBy({ id });
  }

  /**
   * Create a new attempt for an authenticated user.
   * Validates the challenge exists and is published.
   * Returns existing attempt if already submitted (idempotent).
   */
  async createAttempt(userId: string, challengeId: string): Promise<AttemptPublic> {
    // Check for existing attempt (idempotent)
    const existing = await this.attemptRepo.findOne({
      where: { userId, challengeId },
    });
    if (existing) {
      return this.toPublic(existing);
    }

    // Validate challenge exists and is published
    const challenge = await this.challengeRepo.findOneBy({ id: challengeId });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }
    if (challenge.state !== 'PUBLISHED') {
      throw new BadRequestException('Challenge is not available for attempts');
    }

    // Create attempt record (not yet scored)
    const attempt = this.attemptRepo.create({
      userId,
      challengeId,
      selectedOptionId: '', // Will be set on submit
      isCorrect: false,
      score: 0,
      isGuest: false,
      timeTaken: 0,
    });

    const saved = await this.attemptRepo.save(attempt);
    return this.toPublic(saved);
  }

  /**
   * Submit an answer for an attempt.
   * This is the main game action — validates, scores, updates streak.
   *
   * @returns AttemptResult with score, correct option, explanations, etc.
   */
  async submitAnswer(
    userId: string,
    attemptId: string,
    selectedOptionId: string,
    timeTaken: number,
  ): Promise<AttemptResult> {
    return this.dataSource.transaction(async (manager) => {
      // Load attempt
      const attempt = await manager.findOne(Attempt, {
        where: { id: attemptId },
      });

      if (!attempt) {
        throw new NotFoundException('Attempt not found');
      }

      if (attempt.userId !== userId) {
        throw new ForbiddenException('You can only submit your own attempts');
      }

      if (attempt.score > 0 || attempt.isCorrect) {
        // Already submitted — return idempotent result
        return this.buildAttemptResult(attempt);
      }

      // Load challenge and its current revision with options
      const challenge = await manager.findOne(Challenge, {
        where: { id: attempt.challengeId },
      });

      if (!challenge) {
        throw new NotFoundException('Challenge not found');
      }

      if (challenge.state !== 'PUBLISHED') {
        throw new BadRequestException('Challenge is not available for attempts');
      }

      if (!challenge.currentRevisionId) {
        throw new BadRequestException('Challenge has no revision');
      }

      const revision = await manager.findOne(ChallengeRevision, {
        where: { id: challenge.currentRevisionId },
        relations: { options: true },
      });

      if (!revision) {
        throw new NotFoundException('Challenge revision not found');
      }

      // Validate selectedOptionId belongs to this revision
      const selectedOption = revision.options.find(
        (opt) => opt.id === selectedOptionId,
      );
      if (!selectedOption) {
        throw new BadRequestException(
          'Selected option does not belong to this challenge',
        );
      }

      // Find correct option
      const correctOption = revision.options.find((opt) => opt.isCorrect);
      if (!correctOption) {
        throw new BadRequestException('Challenge has no correct option');
      }

      const isCorrect = selectedOption.isCorrect;

      // Determine if this is the user's first attempt on this challenge
      const previousAttempts = await manager.count(Attempt, {
        where: {
          userId,
          challengeId: attempt.challengeId,
          isCorrect: true,
        },
      });
      const isFirstAttempt = previousAttempts === 0;

      // Calculate score (V1: server-authoritative, no time bonus)
      const scoringBreakdown = this.scoringService.calculateScore({
        isCorrect,
        isFirstAttempt,
      });

      // Update attempt
      attempt.selectedOptionId = selectedOptionId;
      attempt.isCorrect = isCorrect;
      attempt.score = scoringBreakdown.total;
      attempt.timeTaken = timeTaken;
      attempt.scoringBreakdown = scoringBreakdown as unknown as Record<string, unknown>;

      await manager.save(Attempt, attempt);

      // Update streak
      if (isCorrect) {
        await this.streaksService.incrementStreak(userId, attempt.createdAt);
      } else {
        await this.streaksService.resetStreak(userId);
      }

      // Load corrected code for response
      const correctedCode = await manager.findOne(ChallengeCorrectedCode, {
        where: { revisionId: revision.id },
      });

      return this.buildAttemptResult(
        attempt,
        correctOption,
        selectedOption,
        correctedCode,
        scoringBreakdown,
      );
    });
  }

  /**
   * Get the result of a previous attempt (for viewing after submission).
   */
  async getResult(attemptId: string, userId: string): Promise<AttemptResult> {
    const attempt = await this.attemptRepo.findOneBy({ id: attemptId });

    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenException('You can only view your own attempts');
    }

    if (attempt.score === 0 && !attempt.isCorrect && !attempt.selectedOptionId) {
      throw new BadRequestException('Attempt has not been submitted yet');
    }

    // Load option details for response
    const selectedOption = attempt.selectedOptionId
      ? await this.optionRepo.findOneBy({ id: attempt.selectedOptionId })
      : null;

    // Find correct option from the challenge's revision
    const challenge = await this.challengeRepo.findOneBy({ id: attempt.challengeId });
    let correctOption: ChallengeOption | null = null;
    let correctedCode: ChallengeCorrectedCode | null = null;

    if (challenge?.currentRevisionId) {
      const revision = await this.revisionRepo.findOne({
        where: { id: challenge.currentRevisionId },
        relations: { options: true },
      });
      if (revision) {
        correctOption = revision.options.find((opt) => opt.isCorrect) ?? null;
        correctedCode = await this.correctedCodeRepo.findOneBy({
          revisionId: revision.id,
        });
      }
    }

    return this.buildAttemptResult(
      attempt,
      correctOption,
      selectedOption,
      correctedCode,
      attempt.scoringBreakdown as unknown as ScoringBreakdown | undefined,
    );
  }

  /**
   * Get attempt history for a user.
   */
  async getHistory(
    userId: string,
    page = 1,
    pageSize = 20,
  ): Promise<{ data: AttemptPublic[]; total: number }> {
    const [attempts, total] = await this.attemptRepo.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      data: attempts.map((a) => this.toPublic(a)),
      total,
    };
  }

  // ─── Helpers ────────────────────────────────────────────────────

  private toPublic(attempt: Attempt): AttemptPublic {
    return {
      id: attempt.id,
      userId: attempt.userId,
      challengeId: attempt.challengeId,
      selectedOptionId: attempt.selectedOptionId,
      isCorrect: attempt.isCorrect,
      score: attempt.score,
      isGuest: attempt.isGuest,
      timeTaken: attempt.timeTaken,
      createdAt: attempt.createdAt.toISOString(),
    };
  }

  private buildAttemptResult(
    attempt: Attempt,
    correctOption?: ChallengeOption | null,
    selectedOption?: ChallengeOption | null,
    correctedCode?: ChallengeCorrectedCode | null,
    scoringBreakdown?: ScoringBreakdown | null,
  ): AttemptResult {
    return {
      attempt: this.toPublic(attempt),
      correctOptionId: correctOption?.id ?? null,
      selectedOptionExplanation: selectedOption?.explanation ?? null,
      correctOptionExplanation: correctOption?.explanation ?? null,
      correctedCode: correctedCode?.correctedCode ?? null,
      takeaway: correctedCode?.takeaway ?? null,
      scoringBreakdown: scoringBreakdown ?? null,
    };
  }
}


