import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import type { ChallengeState } from '@bug-hunt/contracts';
import { Challenge } from './entities/challenge.entity.js';
import { ChallengeRevision } from './entities/challenge-revision.entity.js';
import { ChallengeOption } from './entities/challenge-option.entity.js';
import { ChallengeCorrectedCode } from './entities/challenge-corrected-code.entity.js';
import { ChallengeTag } from './entities/challenge-tag.entity.js';
import { CreateChallengeDto } from './dto/create-challenge.dto.js';
import { UpdateChallengeDto } from './dto/update-challenge.dto.js';
import { ReviewAction } from './dto/review-challenge.dto.js';
import { ListChallengesDto } from './dto/list-challenges.dto.js';
import type { ChallengePublic } from '@bug-hunt/contracts';

// ─── State Machine ─────────────────────────────────────────────────
const VALID_TRANSITIONS: Record<ChallengeState, ChallengeState[]> = {
  DRAFT: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'DRAFT', 'REJECTED'],
  APPROVED: ['SCHEDULED', 'IN_REVIEW'],
  REJECTED: [], // terminal
  SCHEDULED: ['PUBLISHED', 'APPROVED'],
  PUBLISHED: ['ARCHIVED'],
  ARCHIVED: [], // terminal
};

@Injectable()
export class ChallengesService {
  constructor(
    @InjectRepository(Challenge)
    private readonly challengeRepo: Repository<Challenge>,
    @InjectRepository(ChallengeRevision)
    private readonly revisionRepo: Repository<ChallengeRevision>,
    private readonly dataSource: DataSource,
  ) {}

  // ─── Query ─────────────────────────────────────────────────────
  async findById(id: string): Promise<Challenge | null> {
    return this.challengeRepo.findOneBy({ id });
  }

  async findBySlug(slug: string): Promise<Challenge | null> {
    return this.challengeRepo.findOneBy({ slug });
  }

  async findAll(query: ListChallengesDto): Promise<{ data: ChallengePublic[]; total: number }> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const qb = this.challengeRepo.createQueryBuilder('c');

    if (query.state) {
      qb.andWhere('c.state = :state', { state: query.state });
    }
    if (query.difficulty) {
      qb.andWhere('c.difficulty = :difficulty', { difficulty: query.difficulty });
    }
    if (query.categoryId) {
      qb.andWhere('c.category_id = :categoryId', { categoryId: query.categoryId });
    }

    qb.orderBy('c.created_at', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [challenges, total] = await qb.getManyAndCount();
    return {
      data: challenges.map((c) => this.toPublic(c)),
      total,
    };
  }

  // ─── Create ────────────────────────────────────────────────────
  async create(dto: CreateChallengeDto, authorId: string): Promise<ChallengePublic> {
    // Check slug uniqueness
    const existing = await this.challengeRepo.findOneBy({ slug: dto.slug });
    if (existing) {
      throw new ConflictException('Challenge slug already exists');
    }

    return this.dataSource.transaction(async (manager) => {
      // 1. Create challenge
      const challenge = manager.create(Challenge, {
        slug: dto.slug,
        title: dto.title,
        summary: dto.summary ?? '',
        difficulty: dto.difficulty,
        state: 'DRAFT',
        authorId,
        categoryId: dto.categoryId ?? null,
        revisionNumber: 1,
      });
      const savedChallenge = await manager.save(Challenge, challenge);

      // 2. Create revision
      const revision = manager.create(ChallengeRevision, {
        challengeId: savedChallenge.id,
        revisionNumber: 1,
        problemStatement: dto.problemStatement,
        language: dto.language,
        code: dto.code,
        difficulty: dto.difficulty,
        categoryId: dto.categoryId ?? null,
        authorId,
      });
      const savedRevision = await manager.save(ChallengeRevision, revision);

      // 3. Create options
      const options = dto.options.map((opt) =>
        manager.create(ChallengeOption, {
          revisionId: savedRevision.id,
          displayOrder: opt.displayOrder,
          label: opt.label,
          code: opt.code,
          explanation: opt.explanation,
          isCorrect: opt.isCorrect,
        }),
      );
      await manager.save(ChallengeOption, options);

      // 4. Create corrected code
      const correctedCode = manager.create(ChallengeCorrectedCode, {
        revisionId: savedRevision.id,
        correctedCode: dto.correctedCode.correctedCode,
        takeaway: dto.correctedCode.takeaway,
      });
      await manager.save(ChallengeCorrectedCode, correctedCode);

      // 5. Create tags
      if (dto.tagIds?.length) {
        const tags = dto.tagIds.map((tagId) =>
          manager.create(ChallengeTag, {
            challengeId: savedChallenge.id,
            tagId,
          }),
        );
        await manager.save(ChallengeTag, tags);
      }

      // 6. Link current revision
      savedChallenge.currentRevisionId = savedRevision.id;
      await manager.save(Challenge, savedChallenge);

      return this.toPublic(savedChallenge);
    });
  }

  // ─── Update ────────────────────────────────────────────────────
  async update(id: string, dto: UpdateChallengeDto, userId: string): Promise<ChallengePublic> {
    const challenge = await this.challengeRepo.findOneBy({ id });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    if (challenge.state !== 'DRAFT') {
      throw new BadRequestException('Only draft challenges can be edited');
    }

    return this.dataSource.transaction(async (manager) => {
      // Update challenge-level fields
      if (dto.slug !== undefined) {
        const slugTaken = await manager.findOne(Challenge, { where: { slug: dto.slug } });
        if (slugTaken && slugTaken.id !== id) {
          throw new ConflictException('Slug already in use');
        }
        challenge.slug = dto.slug;
      }
      if (dto.title !== undefined) challenge.title = dto.title;
      if (dto.summary !== undefined) challenge.summary = dto.summary;
      if (dto.difficulty !== undefined) challenge.difficulty = dto.difficulty;
      if (dto.categoryId !== undefined) challenge.categoryId = dto.categoryId;

      // If revision content changed, create a new revision
      const needsNewRevision =
        dto.code !== undefined ||
        dto.problemStatement !== undefined ||
        dto.language !== undefined ||
        dto.options !== undefined ||
        dto.correctedCode !== undefined;

      if (needsNewRevision) {
        const newRevisionNumber = challenge.revisionNumber + 1;
        const currentRevision = challenge.currentRevisionId
          ? await manager.findOne(ChallengeRevision, {
              where: { id: challenge.currentRevisionId },
              relations: { options: true, correctedCode: true },
            })
          : null;

        const revision = manager.create(ChallengeRevision, {
          challengeId: id,
          revisionNumber: newRevisionNumber,
          problemStatement: dto.problemStatement ?? currentRevision?.problemStatement ?? '',
          language: dto.language ?? currentRevision?.language ?? '',
          code: dto.code ?? currentRevision?.code ?? '',
          difficulty: dto.difficulty ?? challenge.difficulty,
          categoryId: dto.categoryId ?? challenge.categoryId,
          authorId: userId,
        });
        const savedRevision = await manager.save(ChallengeRevision, revision);

        // Options
        if (dto.options) {
          const options = dto.options.map((opt) =>
            manager.create(ChallengeOption, {
              revisionId: savedRevision.id,
              displayOrder: opt.displayOrder,
              label: opt.label,
              code: opt.code,
              explanation: opt.explanation,
              isCorrect: opt.isCorrect,
            }),
          );
          await manager.save(ChallengeOption, options);
        } else if (currentRevision?.options) {
          // Copy options from previous revision
          const options = currentRevision.options.map((opt) =>
            manager.create(ChallengeOption, {
              revisionId: savedRevision.id,
              displayOrder: opt.displayOrder,
              label: opt.label,
              code: opt.code,
              explanation: opt.explanation,
              isCorrect: opt.isCorrect,
            }),
          );
          await manager.save(ChallengeOption, options);
        }

        // Corrected code
        if (dto.correctedCode) {
          const cc = manager.create(ChallengeCorrectedCode, {
            revisionId: savedRevision.id,
            correctedCode: dto.correctedCode.correctedCode,
            takeaway: dto.correctedCode.takeaway,
          });
          await manager.save(ChallengeCorrectedCode, cc);
        } else if (currentRevision?.correctedCode) {
          const cc = manager.create(ChallengeCorrectedCode, {
            revisionId: savedRevision.id,
            correctedCode: currentRevision.correctedCode.correctedCode,
            takeaway: currentRevision.correctedCode.takeaway,
          });
          await manager.save(ChallengeCorrectedCode, cc);
        }

        challenge.currentRevisionId = savedRevision.id;
        challenge.revisionNumber = newRevisionNumber;
      }

      // Tags
      if (dto.tagIds !== undefined) {
        await manager.delete(ChallengeTag, { challengeId: id });
        if (dto.tagIds.length) {
          const tags = dto.tagIds.map((tagId) =>
            manager.create(ChallengeTag, { challengeId: id, tagId }),
          );
          await manager.save(ChallengeTag, tags);
        }
      }

      const saved = await manager.save(Challenge, challenge);
      return this.toPublic(saved);
    });
  }

  // ─── State Transitions ─────────────────────────────────────────
  async transition(
    id: string,
    toState: ChallengeState,
    reviewerId?: string,
  ): Promise<ChallengePublic> {
    const challenge = await this.challengeRepo.findOneBy({ id });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    const allowed = VALID_TRANSITIONS[challenge.state];
    if (!allowed.includes(toState)) {
      throw new BadRequestException(
        `Invalid transition: ${challenge.state} → ${toState}`,
      );
    }

    // Pre-publish validation
    if (toState === 'PUBLISHED') {
      await this.validateForPublish(challenge);
    }

    challenge.state = toState;
    if (reviewerId) {
      challenge.reviewerId = reviewerId;
    }
    if (toState === 'PUBLISHED') {
      challenge.publishedAt = new Date();
    }
    if (toState === 'ARCHIVED') {
      challenge.archivedAt = new Date();
    }

    const saved = await this.challengeRepo.save(challenge);
    return this.toPublic(saved);
  }

  async review(
    id: string,
    action: ReviewAction,
    reviewerId: string,
    _feedback?: string,
  ): Promise<ChallengePublic> {
    switch (action) {
      case ReviewAction.APPROVE:
        return this.transition(id, 'APPROVED', reviewerId);
      case ReviewAction.REJECT:
        return this.transition(id, 'REJECTED', reviewerId);
      case ReviewAction.REQUEST_CHANGES:
        return this.transition(id, 'DRAFT', reviewerId);
      default:
        throw new BadRequestException('Invalid review action');
    }
  }

  async schedule(id: string, scheduledFor: Date): Promise<ChallengePublic> {
    const challenge = await this.challengeRepo.findOneBy({ id });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }
    if (challenge.state !== 'APPROVED') {
      throw new BadRequestException('Only approved challenges can be scheduled');
    }

    challenge.scheduledFor = scheduledFor;
    challenge.state = 'SCHEDULED';
    const saved = await this.challengeRepo.save(challenge);
    return this.toPublic(saved);
  }

  // ─── Validation ────────────────────────────────────────────────
  private async validateForPublish(challenge: Challenge): Promise<void> {
    if (!challenge.currentRevisionId) {
      throw new BadRequestException('Challenge must have a revision before publishing');
    }

    const revision = await this.revisionRepo.findOne({
      where: { id: challenge.currentRevisionId },
      relations: { options: true, correctedCode: true },
    });

    if (!revision) {
      throw new BadRequestException('Current revision not found');
    }

    if (!revision.problemStatement?.trim()) {
      throw new BadRequestException('Problem statement is required');
    }

    if (!revision.code?.trim()) {
      throw new BadRequestException('Code is required');
    }

    if (!revision.categoryId) {
      throw new BadRequestException('Category is required');
    }

    if (!revision.difficulty) {
      throw new BadRequestException('Difficulty is required');
    }

    if (!revision.options || revision.options.length < 2) {
      throw new BadRequestException('At least 2 options are required');
    }

    const correctCount = revision.options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1) {
      throw new BadRequestException('Exactly one correct option is required');
    }

    for (const opt of revision.options) {
      if (!opt.explanation?.trim()) {
        throw new BadRequestException(`Option ${opt.label} must have an explanation`);
      }
    }

    if (!revision.correctedCode) {
      throw new BadRequestException('Corrected code is required');
    }
  }

  // ─── Delete ────────────────────────────────────────────────────
  async delete(id: string): Promise<void> {
    const challenge = await this.challengeRepo.findOneBy({ id });
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }
    if (challenge.state !== 'DRAFT' && challenge.state !== 'REJECTED') {
      throw new BadRequestException('Only draft or rejected challenges can be deleted');
    }
    await this.challengeRepo.remove(challenge);
  }

  // ─── Helpers ───────────────────────────────────────────────────
  toPublic(challenge: Challenge): ChallengePublic {
    return {
      id: challenge.id,
      slug: challenge.slug,
      title: challenge.title,
      summary: challenge.summary,
      difficulty: challenge.difficulty,
      state: challenge.state,
      authorId: challenge.authorId,
      reviewerId: challenge.reviewerId,
      currentRevisionId: challenge.currentRevisionId,
      categoryId: challenge.categoryId,
      publishedAt: challenge.publishedAt?.toISOString() ?? null,
      scheduledFor: challenge.scheduledFor?.toISOString() ?? null,
      revisionNumber: challenge.revisionNumber,
      createdAt: challenge.createdAt.toISOString(),
      updatedAt: challenge.updatedAt.toISOString(),
    };
  }
}
