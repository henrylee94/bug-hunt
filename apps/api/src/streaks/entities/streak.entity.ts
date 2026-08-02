import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

@Entity('streaks')
@Index(['userId'], { unique: true })
export class Streak {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', unique: true, name: 'user_id' })
  userId!: string;

  @Column({ type: 'int', default: 0, name: 'current_streak' })
  currentStreak!: number;

  @Column({ type: 'int', default: 0, name: 'longest_streak' })
  longestStreak!: number;

  @Column({ type: 'date', nullable: true, name: 'last_attempt_date' })
  lastAttemptDate!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
