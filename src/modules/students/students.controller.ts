import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { CreateStudentDto, UpdateStudentDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TimezoneUtil } from '../../common/utils/timezone.util';

@ApiTags('Students')
@Controller('students')
@ApiBearerAuth('JWT')
export class StudentsController {
  constructor(private studentsService: StudentsService) {}

  /**
   * Format student response
   */
  private formatStudentResponse(student: any) {
    if (!student) {
      throw new Error('Student not found');
    }

    return {
      id: student.id,
      name: student.name,
      email: student.email,
      national_id: student.national_id,
      trackId: student.track.id,
      qr_code: student.qr_code,
      barcode: student.barcode,
      created_at: TimezoneUtil.formatEgyptTime(new Date(student.created_at)),
    };
  }

  /**
   * Create a new student (Super Admin and Training Admin only)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'training_admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new student',
    description: 'Only super_admin and training_admin can create students. Automatically generates QR code and barcode based on national ID.',
  })
  @ApiBody({
    type: CreateStudentDto,
    examples: {
      example1: {
        summary: 'Create new student',
        value: {
          name: 'Ahmed Mohamed',
          email: 'ahmed@example.com',
          national_id: '12345678901234',
          trackId: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Student created successfully',
    schema: {
      example: {
        id: 1,
        name: 'Ahmed Mohamed',
        email: 'ahmed@example.com',
        national_id: '12345678901234',
        trackId: 1,
        qr_code: 'data:image/png;base64,...',
        barcode: '<svg>...</svg>',
        created_at: '2025-11-09T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid input',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin or training_admin can create students',
  })
  @ApiResponse({
    status: 404,
    description: 'Track not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - Student with this national_id or email already exists',
  })
  async create(@Body() createStudentDto: CreateStudentDto, @Request() req: any) {
    // Optional: Validate that training_admin can only add students to their training's tracks
    if (req.user.role === 'training_admin') {
      // This check could be added in a more comprehensive version
      // For now, we allow training_admin to create students
    }

    const student = await this.studentsService.create(createStudentDto);
    return this.formatStudentResponse(student);
  }

  /**
   * Get all students (Super Admin only)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Get all students',
    description: 'Only super_admin can view all students',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all students',
    schema: {
      example: [
        {
          id: 1,
          name: 'Ahmed Mohamed',
          email: 'ahmed@example.com',
          national_id: '12345678901234',
          trackId: 1,
          qr_code: 'data:image/png;base64,...',
          barcode: '<svg>...</svg>',
          created_at: '2025-11-09T10:30:00.000Z',
        },
      ],
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can view students',
  })
  async findAll() {
    const students = await this.studentsService.findAll();
    return students.map(student => this.formatStudentResponse(student));
  }

  /**
   * Get student by ID (Super Admin only)
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiParam({
    name: 'id',
    description: 'Student ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get student by ID',
    description: 'Only super_admin can retrieve student details',
  })
  @ApiResponse({
    status: 200,
    description: 'Student found',
    schema: {
      example: {
        id: 1,
        name: 'Ahmed Mohamed',
        email: 'ahmed@example.com',
        national_id: '12345678901234',
        trackId: 1,
        qr_code: 'data:image/png;base64,...',
        barcode: '<svg>...</svg>',
        created_at: '2025-11-09T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can view students',
  })
  @ApiResponse({
    status: 404,
    description: 'Student not found',
  })
  async findById(@Param('id', ParseIntPipe) id: number) {
    const student = await this.studentsService.findById(id);
    return this.formatStudentResponse(student);
  }

  /**
   * Get students by track ID (Super Admin only)
   */
  @Get('track/:trackId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiParam({
    name: 'trackId',
    description: 'Track ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get students by track ID',
    description: 'Only super_admin can retrieve students for a track',
  })
  @ApiResponse({
    status: 200,
    description: 'List of students in the track',
    schema: {
      example: [
        {
          id: 1,
          name: 'Ahmed Mohamed',
          email: 'ahmed@example.com',
          national_id: '12345678901234',
          trackId: 1,
          qr_code: 'data:image/png;base64,...',
          barcode: '<svg>...</svg>',
          created_at: '2025-11-09T10:30:00.000Z',
        },
      ],
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can view students',
  })
  async findByTrack(@Param('trackId', ParseIntPipe) trackId: number) {
    const students = await this.studentsService.findByTrack(trackId);
    return students.map(student => this.formatStudentResponse(student));
  }

  /**
   * Update student (Super Admin only)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiParam({
    name: 'id',
    description: 'Student ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Update student',
    description: 'Only super_admin can update student details. If national_id changes, QR code and barcode are regenerated.',
  })
  @ApiBody({
    type: UpdateStudentDto,
    examples: {
      example1: {
        summary: 'Update student name and email',
        value: {
          name: 'Ahmed Mohamed Updated',
          email: 'ahmed.new@example.com',
          trackId: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Student updated successfully',
    schema: {
      example: {
        id: 1,
        name: 'Ahmed Mohamed Updated',
        email: 'ahmed.new@example.com',
        national_id: '12345678901234',
        trackId: 1,
        qr_code: 'data:image/png;base64,...',
        barcode: '<svg>...</svg>',
        created_at: '2025-11-09T10:30:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can update students',
  })
  @ApiResponse({
    status: 404,
    description: 'Student or Track not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - Email or national_id already exists',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStudentDto: UpdateStudentDto,
  ) {
    const student = await this.studentsService.update(id, updateStudentDto);
    return this.formatStudentResponse(student);
  }

  /**
   * Delete student (Super Admin only)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiParam({
    name: 'id',
    description: 'Student ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Delete student',
    description: 'Only super_admin can delete students',
  })
  @ApiResponse({
    status: 200,
    description: 'Student deleted successfully',
    schema: {
      example: {
        message: 'Student with ID 1 deleted successfully',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can delete students',
  })
  @ApiResponse({
    status: 404,
    description: 'Student not found',
  })
  async delete(@Param('id', ParseIntPipe) id: number) {
    return await this.studentsService.delete(id);
  }
}
