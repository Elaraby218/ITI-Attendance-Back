import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Training } from './training.entity';
import { Student } from './student.entity';

@Entity('tracks')
export class Track {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @ManyToOne(() => Training, (training) => training.tracks)
  @JoinColumn({ name: 'trainingId' })
  training: Training;

  @OneToMany(() => Student, (student) => student.track)
  students: Student[];
}
