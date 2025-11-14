import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Query,
  Param,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { CheckInDto, CheckOutDto, SearchStudentDto, TrackAttendanceDto, AttendanceRangeDto, EditAttendanceDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TimezoneUtil } from '../../common/utils/timezone.util';

@ApiTags('Attendance')
@Controller('attendance')
@ApiBearerAuth('JWT')
export class AttendanceController {
  constructor(private attendanceService: AttendanceService) {}

  /**
   * Format attendance response
   */
  private formatAttendanceResponse(attendance: any) {
    if (!attendance) {
      throw new Error('Attendance record not found');
    }

    return {
      attendance_id: attendance.id,
      studentId: attendance.student.id,
      date: TimezoneUtil.formatEgyptTime(new Date(attendance.date)),
      check_in_time: TimezoneUtil.formatEgyptTime(
        new Date(attendance.check_in_time),
      ),
      check_out_time: attendance.check_out_time
        ? TimezoneUtil.formatEgyptTime(new Date(attendance.check_out_time))
        : null,
      status: attendance.status,
      created_at: TimezoneUtil.formatEgyptTime(new Date(attendance.created_at)),
    };
  }

  /**
   * Search student by national ID (Office Employee and Super Admin)
   */
  @Get('search-student')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('office_employee', 'super_admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Search student by national ID',
    description: 'Office_employee and super_admin can search for students by national ID. Use query parameter to pass the national ID. Returns student info and today\'s attendance record id if exists.',
  })
  @ApiResponse({
    status: 200,
    description: 'Student found successfully',
    schema: {
      example: {
        id: 1,
        name: 'Ahmed Mohamed',
        email: 'ahmed@example.com',
        national_id: '12345678901234',
        trackId: 1,
        qr_code: 'data:image/png;base64,...',
        barcode: 'data:image/png;base64,...',
        attendance_id: 1,
        created_at: '10/11/2025 10:30:00',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid national ID format or missing national_id query parameter',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only office_employee and super_admin can search students',
  })
  @ApiResponse({
    status: 404,
    description: 'Student not found with this national ID',
  })
  async searchStudent(@Query('national_id') national_id: string) {
    if (!national_id) {
      throw new BadRequestException(
        'national_id query parameter is required',
      );
    }
    
    const searchStudentDto: SearchStudentDto = { national_id };
    const { student, attendance_id } =
      await this.attendanceService.searchStudentByNationalId(searchStudentDto);
    return {
      id: student.id,
      name: student.name,
      email: student.email,
      national_id: student.national_id,
      track_id: student.track.id,
      qr_code: student.qr_code,
      barcode: student.barcode,
      attendance_id,
      created_at: TimezoneUtil.formatEgyptTime(new Date(student.created_at)),
    };
  }

  /**
   * Check-in a student (Office Employee and Super Admin)
   */
  @Post('check-in')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('office_employee', 'super_admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Check-in a student',
    description: 'Office_employee and super_admin can record student check-in',
  })
  @ApiBody({
    type: CheckInDto,
    examples: {
      example1: {
        summary: 'Check-in student to track',
        value: {
          studentId: 1,
          trackId: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Student checked in successfully',
    schema: {
      example: {
        attendance_id: 1,
        studentId: 1,
        date: '2025-11-10',
        check_in_time: '10/11/2025 09:00:15',
        check_out_time: null,
        status: 'present',
        created_at: '10/11/2025 09:00:15',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      'Validation error - student not in track, attendance closed, or already checked in',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only office_employee and super_admin can check in students',
  })
  @ApiResponse({
    status: 404,
    description: 'Student, track, or training not found',
  })
  async checkIn(@Body() checkInDto: CheckInDto) {
    const attendance = await this.attendanceService.checkIn(checkInDto);
    return this.formatAttendanceResponse(attendance);
  }

  /**
   * Check-out a student (Office Employee and Super Admin)
   */
  @Post('check-out')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('office_employee', 'super_admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Check-out a student',
    description: 'Office_employee and super_admin can record student check-out',
  })
  @ApiBody({
    type: CheckOutDto,
    examples: {
      example1: {
        summary: 'Check-out student from attendance',
        value: {
          studentId: 1,
          attendance_id: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Student checked out successfully',
    schema: {
      example: {
        attendance_id: 1,
        studentId: 1,
        date: '2025-11-10',
        check_in_time: '10/11/2025 09:00:15',
        check_out_time: '10/11/2025 17:30:45',
        status: 'present',
        created_at: '10/11/2025 09:00:15',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - attendance record does not belong to student or already checked out',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only office_employee and super_admin can check out students',
  })
  @ApiResponse({
    status: 404,
    description: 'Student or attendance record not found',
  })
  async checkOut(@Body() checkOutDto: CheckOutDto) {
    const attendance = await this.attendanceService.checkOut(checkOutDto);
    return this.formatAttendanceResponse(attendance);
  }

  /**
   * Get all students attendance for a specific track in a training
   * Returns all students in the track with their today's attendance status
   * Super Admin can access all trainings. Training Admin can only access their assigned trainings.
   */
  @Get('track/:trainingId/:trackId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'training_admin')
  @ApiOperation({
    summary: 'Get track attendance for current day',
    description: 'Get all students in a specific track with their attendance status for today. Super Admin can view all trainings. Training Admin can only view trainings assigned to them. Shows check-in and check-out times if present, or absent status with null times.',
  })
  @ApiResponse({
    status: 200,
    description: 'Track attendance retrieved successfully',
    schema: {
      example: [
        {
          student_id: 1,
          name: 'Ahmed Mohamed',
          email: 'ahmed@example.com',
          national_id: '12345678901234',
          status: 'present',
          check_in_time: '2025-11-11T09:00:15.000Z',
          check_out_time: '2025-11-11T17:30:45.000Z',
        },
        {
          student_id: 2,
          name: 'Fatima Ali',
          email: 'fatima@example.com',
          national_id: '98765432109876',
          status: 'absent',
          check_in_time: null,
          check_out_time: null,
        },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid training ID, track ID, or training_admin trying to access another admin\'s training',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Super_admin can access all trainings. Training_admin can only access trainings assigned to them.',
  })
  @ApiResponse({
    status: 404,
    description: 'Track not found in the specified training',
  })
  async getTrackAttendance(
    @Param('trainingId', ParseIntPipe) trainingId: number,
    @Param('trackId', ParseIntPipe) trackId: number,
    @Request() req: any,
  ) {
    // Extract user info from JWT token
    const userRole = req.user?.role;
    const userId = req.user?.id;

    const attendance = await this.attendanceService.getTrackAttendance(
      trainingId,
      trackId,
      userRole,
      userId,
    );
    
    // Format times using TimezoneUtil if check_in_time exists
    return attendance.map((record) => ({
      ...record,
      check_in_time: record.check_in_time
        ? TimezoneUtil.formatEgyptTime(new Date(record.check_in_time))
        : null,
      check_out_time: record.check_out_time
        ? TimezoneUtil.formatEgyptTime(new Date(record.check_out_time))
        : null,
    }));
  }

  /**
   * Get attendance records for a track within a date range
   * Returns all students (present and absent) for the date range
   * By default returns today's attendance
   * (Super Admin and Training Admin only)
   */
  @Get('track/:trainingId/:trackId/range')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'training_admin')
  @ApiQuery({
    name: 'fromDate',
    required: false,
    type: String,
    description: 'Start date in format YYYY-MM-DD. Example: 2025-11-01. If not provided, defaults to today.',
    example: '2025-11-01',
  })
  @ApiQuery({
    name: 'toDate',
    required: false,
    type: String,
    description: 'End date in format YYYY-MM-DD. Example: 2025-11-12. If not provided, defaults to today.',
    example: '2025-11-12',
  })
  @ApiOperation({
    summary: 'Get track attendance by date range',
    description: 'Get all students attendance records for a specific track within a date range. Pass date parameters as query strings in the URL. By default returns today\'s attendance if no dates provided. Super Admin can access all trainings. Training Admin can only access their assigned trainings. Returns all students with present/absent status.',
  })
  @ApiResponse({
    status: 200,
    description: 'Track attendance by date range retrieved successfully, grouped by student',
    schema: {
      example: [
        {
          student_name: 'Ahmed Mohamed',
          attendance_days: [
            {
              date: '2025-11-01',
              check_in_time: '01/11/2025 09:00:15',
              check_out_time: '01/11/2025 17:30:45',
            },
            {
              date: '2025-11-02',
              check_in_time: null,
              check_out_time: null,
            },
            {
              date: '2025-11-03',
              check_in_time: '03/11/2025 09:10:00',
              check_out_time: '03/11/2025 17:25:30',
            },
          ],
        },
        {
          student_name: 'Fatima Ali',
          attendance_days: [
            {
              date: '2025-11-01',
              check_in_time: null,
              check_out_time: null,
            },
            {
              date: '2025-11-02',
              check_in_time: '02/11/2025 09:00:00',
              check_out_time: '02/11/2025 17:30:00',
            },
            {
              date: '2025-11-03',
              check_in_time: null,
              check_out_time: null,
            },
          ],
        },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid date format or training_admin trying to access another admin\'s training',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Super_admin can access all trainings. Training_admin can only access trainings assigned to them.',
  })
  @ApiResponse({
    status: 404,
    description: 'Track not found in the specified training',
  })
  async getTrackAttendanceByRange(
    @Param('trainingId', ParseIntPipe) trainingId: number,
    @Param('trackId', ParseIntPipe) trackId: number,
    @Query() rangeDto: AttendanceRangeDto,
    @Request() req: any,
  ) {
    // Extract user info from JWT token
    const userRole = req.user?.role;
    const userId = req.user?.id;

    const records = await this.attendanceService.getTrackAttendanceByDateRange(
      trainingId,
      trackId,
      rangeDto.fromDate,
      rangeDto.toDate,
      userRole,
      userId,
    );

    // Format times for Egypt timezone
    return records.map((student) => ({
      student_name: student.student_name,
      attendance_days: student.attendance_days.map((day) => ({
        date: day.date,
        check_in_time: day.check_in_time
          ? TimezoneUtil.formatEgyptTime(new Date(day.check_in_time))
          : null,
        check_out_time: day.check_out_time
          ? TimezoneUtil.formatEgyptTime(new Date(day.check_out_time))
          : null,
      })),
    }));
  }

  /**
   * Get weekly attendance for a track (Saturday to Friday)
   * Returns current week's attendance (Saturday to Friday)
   * (Super Admin and Training Admin only)
   */
  @Get('track/:trainingId/:trackId/weekly')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'training_admin')
  @ApiOperation({
    summary: 'Get weekly track attendance (Saturday to Friday)',
    description: 'Get all students in a track with their daily attendance records for the current 7-day week starting from Saturday. Super Admin can access all trainings. Training Admin can only access their assigned trainings.',
  })
  @ApiResponse({
    status: 200,
    description: 'Weekly track attendance retrieved successfully',
    schema: {
      example: [
        {
          student_name: 'Ahmed Mohamed',
          week_attendance: [
            {
              date: '2025-11-08',
              check_in_time: '08/11/2025 09:00:15',
              check_out_time: '08/11/2025 17:30:45',
            },
            {
              date: '2025-11-09',
              check_in_time: null,
              check_out_time: null,
            },
            {
              date: '2025-11-10',
              check_in_time: '10/11/2025 09:10:00',
              check_out_time: '10/11/2025 17:25:30',
            },
            {
              date: '2025-11-11',
              check_in_time: null,
              check_out_time: null,
            },
            {
              date: '2025-11-12',
              check_in_time: '12/11/2025 09:05:00',
              check_out_time: '12/11/2025 17:35:10',
            },
            {
              date: '2025-11-13',
              check_in_time: null,
              check_out_time: null,
            },
            {
              date: '2025-11-14',
              check_in_time: '14/11/2025 09:00:00',
              check_out_time: '14/11/2025 17:30:00',
            },
          ],
        },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - training_admin trying to access another admin\'s training',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Super_admin can access all trainings. Training_admin can only access trainings assigned to them.',
  })
  @ApiResponse({
    status: 404,
    description: 'Track not found in the specified training',
  })
  async getWeeklyTrackAttendance(
    @Param('trainingId', ParseIntPipe) trainingId: number,
    @Param('trackId', ParseIntPipe) trackId: number,
    @Request() req?: any,
  ) {
    const userRole = req.user?.role;
    const userId = req.user?.id;

    const records = await this.attendanceService.getWeeklyTrackAttendance(
      trainingId,
      trackId,
      userRole,
      userId,
    );

    // Format times for Egypt timezone
    return records.map((student) => ({
      student_name: student.student_name,
      week_attendance: student.week_attendance.map((day) => ({
        date: day.date,
        check_in_time: day.check_in_time
          ? TimezoneUtil.formatEgyptTime(new Date(day.check_in_time))
          : null,
        check_out_time: day.check_out_time
          ? TimezoneUtil.formatEgyptTime(new Date(day.check_out_time))
          : null,
      })),
    }));
  }

  /**
   * Edit an attendance record
   * Allows admins and training admins to edit check-in/check-out times
   */
  @Put(':attendanceId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'training_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Edit attendance record',
    description: 'Edit check-in or check-out time for an attendance record. Only super_admin and training_admin can access this endpoint.',
  })
  @ApiBody({
    type: EditAttendanceDto,
    description: 'Attendance record to edit - provide check_in_time and/or check_out_time in ISO format',
    examples: {
      updateCheckInTime: {
        summary: 'Update only check-in time',
        value: {
          attendanceId: 5,
          check_in_time: '2025-11-14T09:15:30Z',
        },
      },
      updateCheckOutTime: {
        summary: 'Update only check-out time',
        value: {
          attendanceId: 5,
          check_out_time: '2025-11-14T17:45:00Z',
        },
      },
      updateBothTimes: {
        summary: 'Update both check-in and check-out times',
        value: {
          attendanceId: 5,
          check_in_time: '2025-11-14T09:15:30Z',
          check_out_time: '2025-11-14T17:45:00Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Attendance record updated successfully',
    examples: {
      success: {
        summary: 'Successful update response',
        value: {
          id: 5,
          date: '2025-11-14',
          check_in_time: '14/11/2025 09:15:30',
          check_out_time: '14/11/2025 17:45:00',
          status: 'present',
          created_at: '2025-11-14T07:24:40.000Z',
          updated_at: '2025-11-14T08:30:15.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid data provided',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin and training_admin can edit attendance records',
  })
  @ApiResponse({
    status: 404,
    description: 'Attendance record not found',
  })
  async editAttendance(
    @Param('attendanceId', ParseIntPipe) attendanceId: number,
    @Body() editAttendanceDto: EditAttendanceDto,
    @Request() req?: any,
  ) {
    // Note: Authorization is already checked by RolesGuard
    const record = await this.attendanceService.editAttendance(
      attendanceId,
      editAttendanceDto.check_in_time,
      editAttendanceDto.check_out_time,
    );

    // Format times using TimezoneUtil
    return {
      ...record,
      check_in_time: record.check_in_time
        ? TimezoneUtil.formatEgyptTime(new Date(record.check_in_time))
        : null,
      check_out_time: record.check_out_time
        ? TimezoneUtil.formatEgyptTime(new Date(record.check_out_time))
        : null,
    };
  }
}
