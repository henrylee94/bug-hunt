import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import type { Difficulty } from '@bug-hunt/contracts';
import { Challenge } from './challenge.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Category } from '../../categories/entities/category.entity.js';
import { ChallengeOption } from './challenge-option.entity.js';
import { ChallengeCorrectedCode } from './challenge-corrected-code.entity.js';

@Entity('challenge_revisions')
@Index(['challengeId'])
export class ChallengeRevision {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'challenge_id' })
  challengeId!: string;

  @Column({ type: 'int', name: 'revision_number' })
  revisionNumber!: number;

  @Column({ type: 'text', name: 'problem_statement' })
  problemStatement!: string;

  @Column({ type: 'varchar', length: 50 })
  language!: string;

  @Column({ type: 'text' })
  code!: string;

  @Column({ type: 'varchar', length: 50 })
  difficulty!: Difficulty;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ type: 'uuid', name: 'author_id' })
  authorId!: string;

  @ManyToOne(() => Challenge, (challenge) => challenge.revisions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'challenge_id' })
  challenge!: Challenge;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @ManyToOne(() => Category, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @OneToMany(() => ChallengeOption, (option) => option.revision)
  options!: ChallengeOption[];

  @OneToOne(() => ChallengeCorrectedCode, (cc) => cc.revision)
  correctedCode!: ChallengeCorrectedCode | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
