import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
} from 'typeorm';
import { Training } from './training.entity';

@Entity('admin_controls')
export class AdminControl {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  training_id: number;

  @Column({ type: 'boolean', default: true })
  is_attendance_open: boolean;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => Training)
  training: Training;
}
