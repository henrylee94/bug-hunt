import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ChallengeRevision } from './challenge-revision.entity.js';

@Entity('challenge_corrected_codes')
@Index(['revisionId'], { unique: true })
export class ChallengeCorrectedCode {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', unique: true, name: 'revision_id' })
  revisionId!: string;

  @Column({ type: 'text', name: 'corrected_code' })
  correctedCode!: string;

  @Column({ type: 'text', default: '' })
  takeaway!: string;

  @OneToOne(() => ChallengeRevision, (rev) => rev.correctedCode, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'revision_id' })
  revision!: ChallengeRevision;
}
