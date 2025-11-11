import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Track } from './track.entity';

@Entity('training')
export class Training {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => User, (user) => user.trainings)
  @JoinColumn({ name: 'adminId' })
  admin: User;

  @OneToMany(() => Track, (track) => track.training)
  tracks: Track[];
}
