import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Challenge } from '../../challenges/entities/challenge.entity.js';
import { ChallengeOption } from '../../challenges/entities/challenge-option.entity.js';

@Entity('attempts')
@Index(['userId', 'challengeId'], { unique: true, where: '"user_id" IS NOT NULL' })
@Index(['userId', 'challengeId'])
@Index(['challengeId', 'createdAt'])
export class Attempt {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @Column({ type: 'uuid', name: 'challenge_id' })
  challengeId!: string;

  @Column({ type: 'uuid', name: 'selected_option_id' })
  selectedOptionId!: string;

  @Column({ type: 'boolean', default: false, name: 'is_correct' })
  isCorrect!: boolean;

  @Column({ type: 'int', default: 0 })
  score!: number;

  @Column({ type: 'boolean', default: false, name: 'is_guest' })
  isGuest!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'guest_session_id' })
  guestSessionId!: string | null;

  @Column({ type: 'int', default: 0, name: 'time_taken' })
  timeTaken!: number;

  @Column({ type: 'jsonb', nullable: true, name: 'scoring_breakdown' })
  scoringBreakdown!: Record<string, unknown> | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;

  @ManyToOne(() => Challenge, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'challenge_id' })
  challenge!: Challenge;

  @ManyToOne(() => ChallengeOption, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'selected_option_id' })
  selectedOption!: ChallengeOption;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
