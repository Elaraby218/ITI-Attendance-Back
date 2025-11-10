import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceService } from './attendance.service';
import { AttendanceController } from './attendance.controller';
import { AttendanceRecord } from '../../entities/attendance-record.entity';
import { Student } from '../../entities/student.entity';
import { Track } from '../../entities/track.entity';
import { AdminControl } from '../../entities/admin-control.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AttendanceRecord, Student, Track, AdminControl]),
  ],
  providers: [AttendanceService],
  controllers: [AttendanceController],
  exports: [AttendanceService],
})
export class AttendanceModule {}
