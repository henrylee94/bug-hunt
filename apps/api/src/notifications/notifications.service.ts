import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity.js';
import type {
  Notification as NotificationInterface,
  PaginatedResponse,
} from '@bug-hunt/contracts';

export interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  message: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepo: Repository<Notification>,
  ) {}

  /**
   * Create a new notification for a user.
   */
  async create(input: CreateNotificationInput): Promise<Notification> {
    const notification = this.notificationRepo.create({
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
    });
    return this.notificationRepo.save(notification);
  }

  /**
   * List notifications for a user, newest first.
   */
  async list(
    userId: string,
    limit: number,
    offset: number,
    unreadOnly: boolean = false,
  ): Promise<PaginatedResponse<NotificationInterface>> {
    const qb = this.notificationRepo
      .createQueryBuilder('n')
      .where('n.user_id = :userId', { userId });

    if (unreadOnly) {
      qb.andWhere('n.read = false');
    }

    const total = await qb.getCount();

    const notifications = await qb
      .orderBy('n.created_at', 'DESC')
      .limit(limit)
      .offset(offset)
      .getMany();

    return {
      data: notifications.map((n) => this.toPublic(n)),
      meta: {
        total,
        page: Math.floor(offset / limit) + 1,
        pageSize: limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Mark a notification as read. Only the owning user can mark their notification.
   */
  async markRead(
    notificationId: string,
    userId: string,
  ): Promise<NotificationInterface> {
    const notification = await this.notificationRepo.findOne({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    notification.read = true;
    notification.readAt = new Date();
    const saved = await this.notificationRepo.save(notification);
    return this.toPublic(saved);
  }

  /**
   * Mark all unread notifications as read for a user.
   */
  async markAllRead(userId: string): Promise<{ count: number }> {
    const result = await this.notificationRepo
      .createQueryBuilder()
      .update(Notification)
      .set({ read: true, readAt: new Date() })
      .where('user_id = :userId', { userId })
      .andWhere('read = false')
      .execute();

    return { count: result.affected ?? 0 };
  }

  private toPublic(n: Notification): NotificationInterface {
    return {
      id: n.id,
      userId: n.userId,
      type: n.type,
      title: n.title,
      message: n.message,
      read: n.read,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    };
  }
}
