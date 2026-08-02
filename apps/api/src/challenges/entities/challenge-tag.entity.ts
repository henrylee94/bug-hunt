import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
} from 'typeorm';
import { Challenge } from './challenge.entity.js';
import { Tag } from '../../tags/entities/tag.entity.js';

@Entity('challenge_tags')
@Index(['challengeId', 'tagId'], { unique: true })
export class ChallengeTag {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @JoinColumn({ name: 'challenge_id' })
  @ManyToOne(() => Challenge, { onDelete: 'CASCADE' })
  challenge!: Challenge;

  challengeId!: string;

  @Index()
  @JoinColumn({ name: 'tag_id' })
  @ManyToOne(() => Tag, { onDelete: 'CASCADE' })
  tag!: Tag;

  tagId!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
