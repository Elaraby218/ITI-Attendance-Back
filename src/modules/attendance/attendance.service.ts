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
   * Get current date in Egypt timezone (Africa/Cairo)
   * Automatically handles DST changes
   */
  private getEgyptToday(): Date {
    const formatter = new Intl.DateTimeFormat('en-EG', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'Africa/Cairo',
    });

    const parts = formatter.formatToParts(new Date());
    const year = parseInt(parts.find(p => p.type === 'year')?.value || '0');
    const month = parseInt(parts.find(p => p.type === 'month')?.value || '0') - 1;
    const day = parseInt(parts.find(p => p.type === 'day')?.value || '0');

    const egyptDate = new Date(year, month, day, 0, 0, 0, 0);
    return egyptDate;
  }

  /**
   * Get day of week in Egypt timezone
   */
  private getEgyptDayOfWeek(): number {
    const formatter = new Intl.DateTimeFormat('en-EG', {
      weekday: 'long',
      timeZone: 'Africa/Cairo',
    });

    const dayName = formatter.format(new Date());
    const days: { [key: string]: number } = {
      Sunday: 0,
      Monday: 1,
      Tuesday: 2,
      Wednesday: 3,
      Thursday: 4,
      Friday: 5,
      Saturday: 6,
    };

    return days[dayName] || 0;
  }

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

    // Get today's LATEST attendance record if exists (using Egypt timezone)
    const today = this.getEgyptToday();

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

    // Check if student already checked in today for this track (using Egypt timezone)
    const today = this.getEgyptToday();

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
   * Edit an attendance record by ID (Admin/Training Admin only)
   * @param attendanceId - Attendance record ID
   * @param check_in_time - Optional new check-in time
   * @param check_out_time - Optional new check-out time
   * @returns Updated attendance record
   */
  async editAttendance(
    attendanceId: number,
    check_in_time?: string,
    check_out_time?: string,
  ): Promise<AttendanceRecord> {
    const attendance = await this.attendanceRepository.findOne({
      where: { id: attendanceId },
      relations: ['student'],
    });

    if (!attendance) {
      throw new NotFoundException(
        `Attendance record with ID ${attendanceId} not found`,
      );
    }

    // Update check-in time if provided
    if (check_in_time) {
      attendance.check_in_time = new Date(check_in_time);
    }

    // Update check-out time if provided
    if (check_out_time) {
      attendance.check_out_time = new Date(check_out_time);
    }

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
   * Get attendance records for a track within a date range, grouped by student
   * @param trainingId - Training ID
   * @param trackId - Track ID
   * @param fromDate - Start date (optional, defaults to today)
   * @param toDate - End date (optional, defaults to today)
   * @param userRole - Role of the requesting user
   * @param userId - ID of the requesting user (required for training_admin)
   * @returns Array of students with their attendance records for the date range
   */
  async getTrackAttendanceByDateRange(
    trainingId: number,
    trackId: number,
    fromDate?: string,
    toDate?: string,
    userRole?: string,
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

    // Parse dates in Egypt timezone - Parse YYYY-MM-DD format without timezone conversion
    let startDate: Date;
    let endDate: Date;

    if (fromDate) {
      // Parse fromDate as YYYY-MM-DD without timezone conversion
      const [startYear, startMonth, startDay] = fromDate.split('-').map(Number);
      startDate = new Date(startYear, startMonth - 1, startDay, 0, 0, 0, 0);
    } else {
      startDate = this.getEgyptToday();
      startDate.setHours(0, 0, 0, 0);
    }

    if (toDate) {
      // Parse toDate as YYYY-MM-DD without timezone conversion
      const [endYear, endMonth, endDay] = toDate.split('-').map(Number);
      endDate = new Date(endYear, endMonth - 1, endDay, 23, 59, 59, 999);
    } else {
      endDate = this.getEgyptToday();
      endDate.setHours(23, 59, 59, 999);
    }

    // Get all students in the track
    const students = track.students;

    // For each student, get their attendance records in the date range
    const result = await Promise.all(
      students.map(async (student) => {
        const records = await this.attendanceRepository.find({
          where: {
            student: { id: student.id },
          },
        });

        // Convert start and end dates to YYYY-MM-DD strings for comparison
        const startDateStr = startDate.getFullYear() + '-' + 
                             String(startDate.getMonth() + 1).padStart(2, '0') + '-' + 
                             String(startDate.getDate()).padStart(2, '0');
        const endDateStr = endDate.getFullYear() + '-' + 
                           String(endDate.getMonth() + 1).padStart(2, '0') + '-' + 
                           String(endDate.getDate()).padStart(2, '0');

        // Filter records by date range (using string comparison)
        const filteredRecords = records.filter((record) => {
          const recordDateStr = new Date(record.date).toISOString().split('T')[0];
          return recordDateStr >= startDateStr && recordDateStr <= endDateStr;
        });

        // Build array of attendance days for this student
        const attendanceDays = [];
        const current = new Date(startDate);
        
        while (true) {
          // Build date string directly from current date components (no UTC conversion)
          const currentYear = current.getFullYear();
          const currentMonth = String(current.getMonth() + 1).padStart(2, '0');
          const currentDay = String(current.getDate()).padStart(2, '0');
          const dateStr = `${currentYear}-${currentMonth}-${currentDay}`;
          
          // Check if we've exceeded the end date
          if (dateStr > endDateStr) {
            break;
          }
          
          // Find record for this date
          const record = filteredRecords.find((r) => {
            const recordDate = new Date(r.date).toISOString().split('T')[0];
            return recordDate === dateStr;
          });

          attendanceDays.push({
            date: dateStr,
            check_in_time: record?.check_in_time || null,
            check_out_time: record?.check_out_time || null,
          });

          current.setDate(current.getDate() + 1);
        }

        return {
          student_name: student.name,
          attendance_days: attendanceDays,
        };
      }),
    );

    return result;
  }

  /**
   * Get weekly attendance for a track (current week: Saturday to Friday)
   * @param trainingId - Training ID
   * @param trackId - Track ID
   * @param userRole - Role of the requesting user
   * @param userId - ID of the requesting user (required for training_admin)
   * @returns Array of students with their daily attendance for the current week
   */
  async getWeeklyTrackAttendance(
    trainingId: number,
    trackId: number,
    userRole?: string,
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

    // Calculate Saturday of current week using Egypt timezone
    const dayOfWeek = this.getEgyptDayOfWeek(); // 0 = Sunday, 6 = Saturday
    
    // Calculate how many days to subtract to get to Saturday
    // If today is Saturday(6): subtract 0, Sunday(0): subtract 6, Monday(1): subtract 2, etc.
    let daysToSubtract: number;
    if (dayOfWeek === 6) {
      daysToSubtract = 0; // Already Saturday
    } else if (dayOfWeek === 0) {
      daysToSubtract = 6; // Sunday, go back 6 days to Saturday
    } else {
      daysToSubtract = dayOfWeek + 1; // Mon(1)->2, Tue(2)->3, etc.
    }
    
    // Get Saturday date in Egypt timezone
    const saturdayDate = this.getEgyptToday();
    saturdayDate.setDate(saturdayDate.getDate() - daysToSubtract);

    // Build array of 7 dates (Saturday to Friday) without using toISOString()
    const week: { date: Date; dateStr: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(saturdayDate);
      date.setDate(date.getDate() + i);
      
      // Build date string directly from date components (no UTC conversion)
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      week.push({
        date,
        dateStr,
      });
    }

    // Get all students in track
    const students = track.students;

    // Build weekly attendance for each student
    const weeklyAttendance = await Promise.all(
      students.map(async (student) => {
        // Get all attendance records for this student
        const records = await this.attendanceRepository.find({
          where: { student: { id: student.id } },
        });

        // Build daily attendance for each of the 7 days
        const weekAttendance = week.map((dayInfo) => {
          // Find record matching this date
          const record = records.find((r) => {
            const recordDate = new Date(r.date).toISOString().split('T')[0];
            return recordDate === dayInfo.dateStr;
          });

          return {
            date: dayInfo.dateStr,
            check_in_time: record?.check_in_time || null,
            check_out_time: record?.check_out_time || null,
          };
        });

        return {
          student_name: student.name,
          week_attendance: weekAttendance,
        };
      }),
    );

    return weeklyAttendance;
  }

}
