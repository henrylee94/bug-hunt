import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity.js';
import type { AuditLog as AuditLogInterface, PaginatedResponse } from '@bug-hunt/contracts';

export interface LogActionInput {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AuditQueryFilters {
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  /**
   * Persist a single audit log entry. Append-only — no updates or deletes.
   */
  async logAction(input: LogActionInput): Promise<AuditLog> {
    const entry = this.auditRepo.create({
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: input.before,
      after: input.after,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
    return this.auditRepo.save(entry);
  }

  /**
   * Query audit logs with optional filters and pagination. Admin-only.
   */
  async queryLogs(
    filters: AuditQueryFilters,
  ): Promise<PaginatedResponse<AuditLogInterface>> {
    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    const qb = this.auditRepo.createQueryBuilder('al');

    if (filters.actorId) {
      qb.andWhere('al.actor_id = :actorId', { actorId: filters.actorId });
    }
    if (filters.action) {
      qb.andWhere('al.action ILIKE :action', { action: `%${filters.action}%` });
    }
    if (filters.entityType) {
      qb.andWhere('al.entity_type = :entityType', {
        entityType: filters.entityType,
      });
    }
    if (filters.entityId) {
      qb.andWhere('al.entity_id = :entityId', { entityId: filters.entityId });
    }
    if (filters.from) {
      qb.andWhere('al.created_at >= :from', { from: new Date(filters.from) });
    }
    if (filters.to) {
      qb.andWhere('al.created_at <= :to', { to: new Date(filters.to) });
    }

    const total = await qb.getCount();

    const logs = await qb
      .orderBy('al.created_at', 'DESC')
      .limit(limit)
      .offset(offset)
      .getMany();

    return {
      data: logs.map((l) => this.toPublic(l)),
      meta: {
        total,
        page: Math.floor(offset / limit) + 1,
        pageSize: limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  private toPublic(log: AuditLog): AuditLogInterface {
    return {
      id: log.id,
      actorId: log.actorId,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      before: log.before,
      after: log.after,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      createdAt: log.createdAt.toISOString(),
    };
  }
}
