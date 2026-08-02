import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import type { ChallengeState, Difficulty } from '@bug-hunt/contracts';
import { User } from '../../users/entities/user.entity.js';
import { Category } from '../../categories/entities/category.entity.js';
import { ChallengeRevision } from './challenge-revision.entity.js';

@Entity('challenges')
@Index(['slug'], { unique: true })
@Index(['state'])
@Index(['scheduledFor'])
@Index(['publishedAt'])
export class Challenge {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 200, unique: true })
  slug!: string;

  @Column({ type: 'varchar', length: 300 })
  title!: string;

  @Column({ type: 'text', default: '' })
  summary!: string;

  @Column({ type: 'varchar', length: 50, default: 'EASY' })
  difficulty!: Difficulty;

  @Column({ type: 'varchar', length: 50, default: 'DRAFT' })
  state!: ChallengeState;

  @Column({ type: 'uuid', name: 'author_id' })
  authorId!: string;

  @Column({ type: 'uuid', nullable: true, name: 'reviewer_id' })
  reviewerId!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'current_revision_id' })
  currentRevisionId!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'category_id' })
  categoryId!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'published_at' })
  publishedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'scheduled_for' })
  scheduledFor!: Date | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'archived_at' })
  archivedAt!: Date | null;

  @Column({ type: 'int', default: 1, name: 'revision_number' })
  revisionNumber!: number;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reviewer_id' })
  reviewer!: User | null;

  @ManyToOne(() => Category, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_id' })
  category!: Category | null;

  @OneToMany(() => ChallengeRevision, (rev) => rev.challenge)
  revisions!: ChallengeRevision[];

  @ManyToOne(() => ChallengeRevision, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'current_revision_id' })
  currentRevision!: ChallengeRevision | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
