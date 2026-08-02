import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ChallengeRevision } from './challenge-revision.entity.js';

@Entity('challenge_options')
@Index(['revisionId'])
export class ChallengeOption {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'revision_id' })
  revisionId!: string;

  @Column({ type: 'int', name: 'display_order' })
  displayOrder!: number;

  @Column({ type: 'varchar', length: 10 })
  label!: string;

  @Column({ type: 'text' })
  code!: string;

  @Column({ type: 'text' })
  explanation!: string;

  @Column({ type: 'boolean', default: false, name: 'is_correct' })
  isCorrect!: boolean;

  @ManyToOne(() => ChallengeRevision, (rev) => rev.options, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'revision_id' })
  revision!: ChallengeRevision;
}
