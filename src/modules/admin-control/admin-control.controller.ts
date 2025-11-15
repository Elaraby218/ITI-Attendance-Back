import {
  Controller,
  Get,
  Put,
  Param,
  Body,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { AdminControlService } from './admin-control.service';
import { UpdateAdminControlDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TimezoneUtil } from '../../common/utils/timezone.util';

@ApiTags('Admin Control')
@Controller('admin-control')
@ApiBearerAuth('JWT')
export class AdminControlController {
  constructor(private adminControlService: AdminControlService) {}

  /**
   * Format AdminControl response
   */
  private formatAdminControlResponse(adminControl: any) {
    if (!adminControl) {
      throw new Error('AdminControl not found');
    }

    return {
      id: adminControl.id,
      trainingId: adminControl.training.id,
      is_attendance_open: adminControl.is_attendance_open,
      updated_at: TimezoneUtil.formatEgyptTime(
        new Date(adminControl.updated_at),
      ),
    };
  }

  /**
   * Get all trainings status (Super Admin only)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiOperation({
    summary: 'Get all trainings attendance control status',
    description: 'Only super_admin can view attendance control status for all trainings. Returns a list of all trainings with their is_attendance_open status.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all trainings with their attendance control status',
    schema: {
      example: [
        {
          id: 1,
          trainingId: 1,
          trainingName: 'Advanced NestJS',
          is_attendance_open: true,
          updated_at: '2025-11-15T08:30:00.000Z',
        },
        {
          id: 2,
          trainingId: 2,
          trainingName: 'React Fundamentals',
          is_attendance_open: false,
          updated_at: '2025-11-15T09:15:00.000Z',
        },
        {
          id: 3,
          trainingId: 3,
          trainingName: 'Python Basics',
          is_attendance_open: true,
          updated_at: '2025-11-14T16:45:00.000Z',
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
    description: 'Forbidden - Only super_admin can view admin control',
  })
  async getAllTrainingsStatus() {
    const statuses = await this.adminControlService.getAllTrainingsStatus();
    return statuses.map(status => ({
      ...status,
      updated_at: TimezoneUtil.formatEgyptTime(new Date(status.updated_at)),
    }));
  }

  /**
   * Get AdminControl status for a training (Super Admin only)
   */
  @Get(':trainingId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiParam({
    name: 'trainingId',
    description: 'Training ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get AdminControl status for a training',
    description: 'Only super_admin can view attendance control status',
  })
  @ApiResponse({
    status: 200,
    description: 'AdminControl status retrieved successfully',
    schema: {
      example: {
        id: 1,
        trainingId: 1,
        is_attendance_open: true,
        updated_at: '10/11/2025 14:30:45',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can view admin control',
  })
  @ApiResponse({
    status: 404,
    description: 'Training or AdminControl not found',
  })
  async getByTraining(
    @Param('trainingId', ParseIntPipe) trainingId: number,
  ) {
    const adminControl =
      await this.adminControlService.getByTraining(trainingId);
    return this.formatAdminControlResponse(adminControl);
  }

  /**
   * Update AdminControl (open/close attendance) for a training (Super Admin only)
   */
  @Put(':trainingId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiParam({
    name: 'trainingId',
    description: 'Training ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Update AdminControl (open/close attendance)',
    description: 'Only super_admin can open or close attendance for a training',
  })
  @ApiBody({
    type: UpdateAdminControlDto,
    examples: {
      example1: {
        summary: 'Open attendance',
        value: {
          is_attendance_open: true,
        },
      },
      example2: {
        summary: 'Close attendance',
        value: {
          is_attendance_open: false,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'AdminControl updated successfully',
    schema: {
      example: {
        id: 1,
        trainingId: 1,
        is_attendance_open: false,
        updated_at: '10/11/2025 14:31:20',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - is_attendance_open must be boolean',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can update admin control',
  })
  @ApiResponse({
    status: 404,
    description: 'Training or AdminControl not found',
  })
  async updateByTraining(
    @Param('trainingId', ParseIntPipe) trainingId: number,
    @Body() updateAdminControlDto: UpdateAdminControlDto,
  ) {
    const adminControl =
      await this.adminControlService.updateByTraining(
        trainingId,
        updateAdminControlDto,
      );
    return this.formatAdminControlResponse(adminControl);
  }
}
