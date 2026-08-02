import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { Session } from './entities/session.entity.js';
import { SessionRevokedReason } from '@bug-hunt/contracts';
import * as crypto from 'node:crypto';

export interface CreateSessionInput {
  userId: string;
  refreshToken: string;
  familyId: string;
  deviceLabel: string;
  userAgentSummary: string;
  expiresAt: Date;
}

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepo: Repository<Session>,
  ) {}

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  async create(input: CreateSessionInput): Promise<Session> {
    const session = this.sessionRepo.create({
      userId: input.userId,
      refreshTokenHash: this.hashToken(input.refreshToken),
      familyId: input.familyId,
      deviceLabel: input.deviceLabel,
      userAgentSummary: input.userAgentSummary,
      expiresAt: input.expiresAt,
    });
    return this.sessionRepo.save(session);
  }

  async findByRefreshToken(refreshToken: string): Promise<Session | null> {
    const hash = this.hashToken(refreshToken);
    return this.sessionRepo.findOneBy({ refreshTokenHash: hash });
  }

  async findById(id: string): Promise<Session | null> {
    return this.sessionRepo.findOneBy({ id });
  }

  async findActiveByUserId(userId: string): Promise<Session[]> {
    return this.sessionRepo.find({
      where: {
        userId,
        revokedAt: IsNull(),
      },
      order: { lastUsedAt: 'DESC' },
    });
  }

  async revoke(sessionId: string, reason: SessionRevokedReason): Promise<void> {
    await this.sessionRepo.update(
      { id: sessionId },
      { revokedAt: new Date(), revokedReason: reason },
    );
  }

  async revokeAllForUser(userId: string, reason: SessionRevokedReason, exceptSessionId?: string): Promise<void> {
    const qb = this.sessionRepo
      .createQueryBuilder()
      .update(Session)
      .set({ revokedAt: new Date(), revokedReason: reason })
      .where('user_id = :userId', { userId })
      .andWhere('revoked_at IS NULL');

    if (exceptSessionId) {
      qb.andWhere('id != :exceptId', { exceptId: exceptSessionId });
    }

    await qb.execute();
  }

  async revokeFamily(familyId: string, reason: SessionRevokedReason): Promise<void> {
    await this.sessionRepo.update(
      { familyId, revokedAt: IsNull() },
      { revokedAt: new Date(), revokedReason: reason },
    );
  }

  async isFamilyCompromised(familyId: string, _currentSessionId: string): Promise<boolean> {
    // If any session in the family was revoked due to TOKEN_REUSE, the family is compromised
    const reused = await this.sessionRepo.findOneBy({
      familyId,
      revokedReason: 'TOKEN_REUSE' as SessionRevokedReason,
    });
    return reused !== null;
  }

  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepo.delete({
      expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
    });
    return result.affected ?? 0;
  }

  toInfo(session: Session, currentSessionId: string) {
    return {
      id: session.id,
      userId: session.userId,
      deviceLabel: session.deviceLabel,
      userAgentSummary: session.userAgentSummary,
      createdAt: session.createdAt.toISOString(),
      lastUsedAt: session.lastUsedAt.toISOString(),
      expiresAt: session.expiresAt.toISOString(),
      revokedAt: session.revokedAt?.toISOString() ?? null,
      revokedReason: session.revokedReason,
      isCurrent: session.id === currentSessionId,
    };
  }
}
