import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Training } from './training.entity';

@Entity('admin_controls')
export class AdminControl {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'boolean', default: true })
  is_attendance_open: boolean;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => Training)
  @JoinColumn({ name: 'trainingId' })
  training: Training;
}
