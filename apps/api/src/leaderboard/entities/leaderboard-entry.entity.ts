import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

@Entity('leaderboard_entries')
@Index(['userId', 'period'], { unique: true })
@Index(['period', 'totalScore'])
export class LeaderboardEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @Column({ type: 'varchar', length: 50, name: 'period' })
  period!: string; // 'weekly:2026-W31' or 'all-time'

  @Column({ type: 'int', default: 0, name: 'total_score' })
  totalScore!: number;

  @Column({ type: 'int', default: 0, name: 'challenges_completed' })
  challengesCompleted!: number;

  @Column({ type: 'int', default: 0, name: 'correct_answers' })
  correctAnswers!: number;

  @Column({ type: 'int', default: 0, name: 'rank' })
  rank!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
