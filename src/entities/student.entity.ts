import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { Track } from './track.entity';
import { AttendanceRecord } from './attendance-record.entity';

@Entity('students')
export class Student {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  track_id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  national_id: string;

  @Column({ type: 'text', unique: true })
  qr_code: string;

  @Column({ type: 'text', unique: true })
  barcode: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Track, (track) => track.students)
  track: Track;

  @OneToMany(() => AttendanceRecord, (record) => record.student)
  attendance_records: AttendanceRecord[];
}
