import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Student } from './student.entity';

@Entity('attendance_records')
export class AttendanceRecord {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'timestamp' })
  check_in_time: Date;

  @Column({ type: 'timestamp', nullable: true })
  check_out_time: Date;

  @Column({ type: 'varchar', length: 50, default: 'absent' })
  status: string; // 'present', 'absent', 'late', etc.

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Student, (student) => student.attendance_records)
  @JoinColumn({ name: 'studentId' })
  student: Student;
}
