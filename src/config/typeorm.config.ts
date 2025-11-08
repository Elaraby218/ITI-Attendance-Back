import 'dotenv/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { Training } from '../entities/training.entity';
import { Track } from '../entities/track.entity';
import { Student } from '../entities/student.entity';
import { AttendanceRecord } from '../entities/attendance-record.entity';
import { AdminControl } from '../entities/admin-control.entity';

const databaseUrl = process.env.DATABASE_URL;
//console.log('🔍 Database Connection Check:');
//console.log('DATABASE_URL:', databaseUrl ? databaseUrl.split('@')[0] + '@' + databaseUrl.split('@')[1] : 'UNDEFINED');

if (!databaseUrl) {
  throw new Error('❌ DATABASE_URL is not defined in .env file');
}

export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  url: databaseUrl,
  entities: [User, Training, Track, Student, AttendanceRecord, AdminControl],
  synchronize: true,
  logging: false, 
  dropSchema: false,
  ssl: process.env.NODE_ENV === 'production' 
    ? { rejectUnauthorized: false }
    : false,
  retryAttempts: 5,
  retryDelay: 3000,
};
