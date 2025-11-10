import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AttendanceRecord } from '../../entities/attendance-record.entity';
import { Student } from '../../entities/student.entity';
import { Track } from '../../entities/track.entity';
import { AdminControl } from '../../entities/admin-control.entity';
import { CheckInDto, CheckOutDto, SearchStudentDto } from './dto';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(AttendanceRecord)
    private attendanceRepository: Repository<AttendanceRecord>,
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
    @InjectRepository(Track)
    private trackRepository: Repository<Track>,
    @InjectRepository(AdminControl)
    private adminControlRepository: Repository<AdminControl>,
  ) {}

  /**
   * Search student by national ID with today's attendance record
   * @param searchStudentDto - Contains national_id
   * @returns Student with track details and today's attendance record id (if exists)
   */
  async searchStudentByNationalId(
    searchStudentDto: SearchStudentDto,
  ): Promise<{ student: Student; attendance_id: number | null }> {
    const student = await this.studentRepository.findOne({
      where: { national_id: searchStudentDto.national_id },
      relations: ['track', 'track.training'],
    });

    if (!student) {
      throw new NotFoundException(
        `Student with national ID ${searchStudentDto.national_id} not found`,
      );
    }

    // Get today's attendance record if exists
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayAttendance = await this.attendanceRepository.findOne({
      where: {
        student_id: student.id,
        date: today,
      },
    });

    return {
      student,
      attendance_id: todayAttendance?.id || null,
    };
  }

  /**
   * Check-in a student
   * Creates new attendance record with check_in_time
   * Verifies attendance is open for the training
   */
  async checkIn(checkInDto: CheckInDto): Promise<AttendanceRecord> {
    const { student_id, track_id } = checkInDto;

    // Verify student exists
    const student = await this.studentRepository.findOne({
      where: { id: student_id },
      relations: ['track', 'track.training'],
    });

    if (!student) {
      throw new NotFoundException(`Student with ID ${student_id} not found`);
    }

    // Verify track exists and student is in this track
    const track = await this.trackRepository.findOne({
      where: { id: track_id },
      relations: ['training'],
    });

    if (!track) {
      throw new NotFoundException(`Track with ID ${track_id} not found`);
    }

    if (student.track_id !== track_id) {
      throw new BadRequestException(
        `Student is not assigned to track with ID ${track_id}`,
      );
    }

    // Verify attendance is open for this training
    const adminControl = await this.adminControlRepository.findOne({
      where: { training_id: track.training_id },
    });

    if (!adminControl) {
      throw new NotFoundException(
        `AdminControl not found for training ID ${track.training_id}`,
      );
    }

    if (!adminControl.is_attendance_open) {
      throw new BadRequestException(
        `Attendance is currently closed for this training`,
      );
    }

    // Check if student already checked in today for this track
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingCheckIn = await this.attendanceRepository.findOne({
      where: {
        student_id,
        date: today,
      },
    });

    if (existingCheckIn && !existingCheckIn.check_out_time) {
      throw new BadRequestException(
        `Student already checked in today. Please check out first before checking in again.`,
      );
    }

    // Create attendance record
    const attendance = this.attendanceRepository.create({
      student_id,
      date: today,
      check_in_time: new Date(),
      status: 'present',
    });

    return await this.attendanceRepository.save(attendance);
  }

  /**
   * Check-out a student
   * Updates existing attendance record with check_out_time
   */
  async checkOut(checkOutDto: CheckOutDto): Promise<AttendanceRecord> {
    const { student_id, attendance_id } = checkOutDto;

    // Verify student exists
    const student = await this.studentRepository.findOne({
      where: { id: student_id },
    });

    if (!student) {
      throw new NotFoundException(`Student with ID ${student_id} not found`);
    }

    // Verify attendance record exists and belongs to this student
    const attendance = await this.attendanceRepository.findOne({
      where: { id: attendance_id },
      relations: ['student'],
    });

    if (!attendance) {
      throw new NotFoundException(
        `Attendance record with ID ${attendance_id} not found`,
      );
    }

    if (attendance.student_id !== student_id) {
      throw new BadRequestException(
        `Attendance record does not belong to this student`,
      );
    }

    // Verify not already checked out
    if (attendance.check_out_time) {
      throw new BadRequestException(
        `Student already checked out at ${attendance.check_out_time}`,
      );
    }

    // Update attendance record with check-out time
    attendance.check_out_time = new Date();

    return await this.attendanceRepository.save(attendance);
  }

  /**
   * Get today's attendance for a student
   * @param student_id - Student ID
   * @returns Today's attendance record if exists
   */
  async getTodayAttendance(student_id: number): Promise<AttendanceRecord | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return await this.attendanceRepository.findOne({
      where: {
        student_id,
        date: today,
      },
      relations: ['student'],
    });
  }
}
