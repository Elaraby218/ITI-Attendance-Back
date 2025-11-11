import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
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
import { TrainingService } from './training.service';
import { CreateTrainingDto, UpdateTrainingDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TimezoneUtil } from '../../common/utils/timezone.util';

@ApiTags('Training')
@Controller('trainings')
export class TrainingController {
  constructor(private trainingService: TrainingService) {}

  /**
   * Format training response
   */
  private formatTrainingResponse(training: any) {
    if (!training) {
      throw new Error('Training not found');
    }

    return {
      id: training.id,
      name: training.name,
      adminId: training.admin.id,
      created_at: TimezoneUtil.formatEgyptTime(training.created_at),
    };
  }

  /**
   * Create a new training (Super Admin only)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Create a new training',
    description: 'Only super_admin can create trainings. Assign a training admin to the training.',
  })
  @ApiBody({
    type: CreateTrainingDto,
    examples: {
      example1: {
        summary: 'Create new training',
        value: {
          name: 'Advanced JavaScript Training',
          adminId: 2,
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Training created successfully',
    schema: {
      example: {
        id: 1,
        name: 'Advanced JavaScript Training',
        adminId: 2,
        created_at: '2025-11-08 12:03:10',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error or admin does not have correct role',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can create trainings',
  })
  @ApiResponse({
    status: 404,
    description: 'Admin user not found',
  })
  async create(@Body() createTrainingDto: CreateTrainingDto) {
    const training = await this.trainingService.create(createTrainingDto);
    return this.formatTrainingResponse(training);
  }

  /**
   * Get all trainings (Super Admin only)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get all trainings',
    description: 'Only super_admin can view all trainings',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all trainings',
    schema: {
      example: [
        {
          id: 1,
          name: 'Advanced JavaScript Training',
          adminId: 2,
          created_at: '2025-11-08 12:03:10',
        },
        {
          id: 2,
          name: 'Python Bootcamp',
          adminId: 3,
          created_at: '2025-11-07 10:15:45',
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
    description: 'Forbidden - Only super_admin can view trainings',
  })
  async findAll() {
    const trainings = await this.trainingService.findAll();
    return trainings.map(training => this.formatTrainingResponse(training));
  }

  /**
   * Get training by ID (Super Admin only)
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'Training ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get training by ID',
    description: 'Only super_admin can retrieve training details',
  })
  @ApiResponse({
    status: 200,
    description: 'Training found',
    schema: {
      example: {
        id: 1,
        name: 'Advanced JavaScript Training',
        adminId: 2,
        created_at: '2025-11-08 12:03:10',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can view trainings',
  })
  @ApiResponse({
    status: 404,
    description: 'Training not found',
  })
  async findById(@Param('id', ParseIntPipe) id: number) {
    const training = await this.trainingService.findById(id);
    return this.formatTrainingResponse(training);
  }

  /**
   * Update training by ID (Super Admin only)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'Training ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Update training by ID',
    description: 'Only super_admin can update trainings',
  })
  @ApiBody({
    type: UpdateTrainingDto,
    examples: {
      example1: {
        summary: 'Update training name and admin',
        value: {
          name: 'Updated Training Name',
          adminId: 2,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Training updated successfully',
    schema: {
      example: {
        id: 1,
        name: 'Updated Training Name',
        adminId: 2,
        created_at: '2025-11-08 12:03:10',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error or admin does not have correct role',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can update trainings',
  })
  @ApiResponse({
    status: 404,
    description: 'Training or admin not found',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTrainingDto: UpdateTrainingDto,
  ) {
    const training = await this.trainingService.update(id, updateTrainingDto);
    return this.formatTrainingResponse(training);
  }

  /**
   * Delete training by ID (Super Admin only)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'Training ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Delete training by ID',
    description: 'Only super_admin can delete trainings',
  })
  @ApiResponse({
    status: 200,
    description: 'Training deleted successfully',
    schema: {
      example: {
        message: 'Training with ID 1 deleted successfully',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can delete trainings',
  })
  @ApiResponse({
    status: 404,
    description: 'Training not found',
  })
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.trainingService.delete(id);
  }
}
