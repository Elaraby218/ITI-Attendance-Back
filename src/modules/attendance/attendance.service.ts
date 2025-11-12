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
   * @returns Student with track details and today's attendance record id (if exists - returns LATEST today's record)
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

    // Get today's LATEST attendance record if exists
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayAttendance = await this.attendanceRepository.findOne({
      where: {
        student: { id: student.id },
        date: today,
      },
      order: {
        id: 'DESC', // Get the latest attendance record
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
    const { studentId, trackId } = checkInDto;

    // Verify student exists
    const student = await this.studentRepository.findOne({
      where: { id: studentId },
      relations: ['track', 'track.training'],
    });

    if (!student) {
      throw new NotFoundException(`Student with ID ${studentId} not found`);
    }

    // Verify track exists and student is in this track
    const track = await this.trackRepository.findOne({
      where: { id: trackId },
      relations: ['training'],
    });

    if (!track) {
      throw new NotFoundException(`Track with ID ${trackId} not found`);
    }

    if (student.track.id !== trackId) {
      throw new BadRequestException(
        `Student is not assigned to track with ID ${trackId}`,
      );
    }

    // Verify attendance is open for this training
    const adminControl = await this.adminControlRepository.findOne({
      where: { training: { id: track.training.id } },
    });

    if (!adminControl) {
      throw new NotFoundException(
        `AdminControl not found for training ID ${track.training.id}`,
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
        student: { id: studentId },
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
      student,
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
    const { studentId, attendance_id } = checkOutDto;

    // Verify student exists
    const student = await this.studentRepository.findOne({
      where: { id: studentId },
    });

    if (!student) {
      throw new NotFoundException(`Student with ID ${studentId} not found`);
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

    if (attendance.student.id !== studentId) {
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
        student: { id: student_id },
        date: today,
      },
      relations: ['student'],
    });
  }

  /**
   * Get all students in a track with their today's attendance status
   * @param trainingId - Training ID
   * @param trackId - Track ID
   * @param userRole - Role of the requesting user
   * @param userId - ID of the requesting user (required for training_admin)
   * @returns Array of students with attendance status for current day
   */
  async getTrackAttendance(
    trainingId: number,
    trackId: number,
    userRole: string,
    userId?: number,
  ): Promise<any[]> {
    // Verify training and track exist
    const track = await this.trackRepository.findOne({
      where: { id: trackId, training: { id: trainingId } },
      relations: ['training', 'training.admin', 'students'],
    });

    if (!track) {
      throw new NotFoundException(
        `Track with ID ${trackId} not found in training ${trainingId}`,
      );
    }

    // Authorization check: training_admin can only access their own training
    if (userRole === 'training_admin') {
      if (track.training.admin.id !== userId) {
        throw new BadRequestException(
          `You do not have permission to access attendance for this training. Only the assigned training admin can view this data.`,
        );
      }
    }

    // Get today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all students in this track with their today's attendance
    const studentsWithAttendance = await Promise.all(
      track.students.map(async (student) => {
        const attendance = await this.attendanceRepository.findOne({
          where: {
            student: { id: student.id },
            date: today,
          },
        });

        return {
          student_id: student.id,
          name: student.name,
          email: student.email,
          national_id: student.national_id,
          status: attendance ? attendance.status : 'absent',
          check_in_time: attendance
            ? attendance.check_in_time
            : null,
          check_out_time: attendance
            ? attendance.check_out_time
            : null,
        };
      }),
    );

    return studentsWithAttendance;
  }

  /**
   * Get attendance records for a track within a date range, grouped by date
   * @param trainingId - Training ID
   * @param trackId - Track ID
   * @param fromDate - Start date (optional, defaults to today)
   * @param toDate - End date (optional, defaults to today)
   * @param userRole - Role of the requesting user
   * @param userId - ID of the requesting user (required for training_admin)
   * @returns Object with dates as keys and array of students as values, grouped by date
   */
  async getTrackAttendanceByDateRange(
    trainingId: number,
    trackId: number,
    fromDate?: string,
    toDate?: string,
    userRole?: string,
    userId?: number,
  ): Promise<any> {
    // Verify training and track exist
    const track = await this.trackRepository.findOne({
      where: { id: trackId, training: { id: trainingId } },
      relations: ['training', 'training.admin', 'students'],
    });

    if (!track) {
      throw new NotFoundException(
        `Track with ID ${trackId} not found in training ${trainingId}`,
      );
    }

    // Authorization check: training_admin can only access their own training
    if (userRole === 'training_admin') {
      if (track.training.admin.id !== userId) {
        throw new BadRequestException(
          `You do not have permission to access attendance for this training. Only the assigned training admin can view this data.`,
        );
      }
    }

    // Parse dates - default to today if not provided
    let startDate = new Date();
    let endDate = new Date();

    if (fromDate) {
      startDate = new Date(fromDate);
      startDate.setHours(0, 0, 0, 0);
    } else {
      startDate.setHours(0, 0, 0, 0);
    }

    if (toDate) {
      endDate = new Date(toDate);
      endDate.setHours(23, 59, 59, 999);
    } else {
      endDate.setHours(23, 59, 59, 999);
    }

    // Get all students in the track
    const students = track.students;

    // For each student, get their attendance records in the date range
    const attendanceRecords = await Promise.all(
      students.map(async (student) => {
        const records = await this.attendanceRepository.find({
          where: {
            student: { id: student.id },
          },
          order: {
            date: 'DESC',
          },
        });

        // Filter records by date range
        const filteredRecords = records.filter((record) => {
          const recordDate = new Date(record.date);
          return recordDate >= startDate && recordDate <= endDate;
        });

        // If student has attendance records in the range, return them
        if (filteredRecords.length > 0) {
          return filteredRecords.map((record) => ({
            name: student.name,
            check_in_time: record.check_in_time,
            check_out_time: record.check_out_time,
            date: record.date,
          }));
        }

        // If no attendance records, create absence entries for each day in the range
        const absenceDates = [];
        const current = new Date(startDate);
        while (current <= endDate) {
          absenceDates.push({
            name: student.name,
            check_in_time: null,
            check_out_time: null,
            date: new Date(current),
          });
          current.setDate(current.getDate() + 1);
        }

        return absenceDates;
      }),
    );

    // Flatten the array
    const allRecords = attendanceRecords.flat();

    // Group records by date
    const groupedByDate = allRecords.reduce((acc, record) => {
      const dateKey = new Date(record.date).toISOString().split('T')[0]; // Get date in YYYY-MM-DD format
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(record);
      return acc;
    }, {} as Record<string, any[]>);

    // Sort dates in descending order (newest first)
    const sortedGroupedByDate = {};
    Object.keys(groupedByDate)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      .forEach((date) => {
        sortedGroupedByDate[date] = groupedByDate[date];
      });

    return sortedGroupedByDate;
  }
}
