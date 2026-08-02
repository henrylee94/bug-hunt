import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('badges')
export class Badge {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  name!: string;

  @Column({ type: 'varchar', length: 100, name: 'display_name' })
  displayName!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'varchar', length: 512, nullable: true, name: 'icon_url' })
  iconUrl!: string | null;

  @Column({ type: 'text' })
  criteria!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
