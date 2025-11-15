import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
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
import { TrackService } from './track.service';
import { CreateTrackDto, UpdateTrackDto, BulkCreateTracksDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Tracks')
@Controller('tracks')
export class TrackController {
  constructor(private trackService: TrackService) {}

  /**
   * Format track response
   */
  private formatTrackResponse(track: any) {
    if (!track) {
      throw new Error('Track not found');
    }

    return {
      id: track.id,
      name: track.name,
      trainingId: track.training.id,
    };
  }

  /**
   * Create a new track (Super Admin only)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Create a new track',
    description: 'Only super_admin can create tracks. Requires training ID.',
  })
  @ApiBody({
    type: CreateTrackDto,
    examples: {
      example1: {
        summary: 'Create track for training',
        value: {
          name: 'Track A',
          trainingId: 1,
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Track created successfully',
    schema: {
      example: {
        id: 1,
        name: 'Track A',
        trainingId: 1,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can create tracks',
  })
  @ApiResponse({
    status: 404,
    description: 'Training not found',
  })
  async create(@Body() createTrackDto: CreateTrackDto) {
    const track = await this.trackService.create(createTrackDto);
    return this.formatTrackResponse(track);
  }

  /**
   * Create multiple tracks for a training (Super Admin only)
   */
  @Post('bulk')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Create multiple tracks for a training',
    description: 'Only super_admin can bulk create tracks. Requires training ID and array of track names.',
  })
  @ApiBody({
    type: BulkCreateTracksDto,
    examples: {
      example1: {
        summary: 'Bulk create tracks',
        value: {
          trainingId: 1,
          track_names: ['Track A', 'Track B', 'Track C'],
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Tracks created successfully',
    schema: {
      example: [
        {
          id: 1,
          name: 'Track A',
          trainingId: 1,
        },
        {
          id: 2,
          name: 'Track B',
          trainingId: 1,
        },
        {
          id: 3,
          name: 'Track C',
          trainingId: 1,
        },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid trainingId or empty track_names array',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can create tracks',
  })
  @ApiResponse({
    status: 404,
    description: 'Training not found',
  })
  async bulkCreate(@Body() bulkCreateTracksDto: BulkCreateTracksDto) {
    const tracks = await this.trackService.bulkCreate(bulkCreateTracksDto);
    return tracks.map(track => this.formatTrackResponse(track));
  }

  /**
   * Get all tracks grouped by training (Super Admin only)
   */
  @Get('grouped/by-training')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get all tracks grouped by training',
    description: 'Only super_admin can view all tracks grouped by their training. Returns training info with associated tracks.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of trainings with their associated tracks',
    schema: {
      example: [
        {
          training: {
            id: 1,
            name: 'Advanced NestJS',
          },
          tracks: [
            {
              id: 1,
              name: 'Track A',
            },
            {
              id: 2,
              name: 'Track B',
            },
            {
              id: 3,
              name: 'Track C',
            },
          ],
        },
        {
          training: {
            id: 2,
            name: 'React Fundamentals',
          },
          tracks: [
            {
              id: 4,
              name: 'Track X',
            },
            {
              id: 5,
              name: 'Track Y',
            },
          ],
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
    description: 'Forbidden - Only super_admin can access this endpoint',
  })
  async findAllGroupedByTraining() {
    return this.trackService.findAllGroupedByTraining();
  }

  /**
   * Get all tracks (Super Admin only)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get all tracks',
    description: 'Only super_admin can view all tracks',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all tracks',
    schema: {
      example: [
        {
          id: 1,
          name: 'Track A',
          trainingId: 1,
        },
        {
          id: 2,
          name: 'Track B',
          trainingId: 1,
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
    description: 'Forbidden - Only super_admin can view tracks',
  })
  async findAll() {
    const tracks = await this.trackService.findAll();
    return tracks.map(track => this.formatTrackResponse(track));
  }

  /**
   * Get track by ID (Super Admin only)
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'Track ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get track by ID',
    description: 'Only super_admin can retrieve track details',
  })
  @ApiResponse({
    status: 200,
    description: 'Track found',
    schema: {
      example: {
        id: 1,
        name: 'Track A',
        trainingId: 1,
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can view tracks',
  })
  @ApiResponse({
    status: 404,
    description: 'Track not found',
  })
  async findById(@Param('id', ParseIntPipe) id: number) {
    const track = await this.trackService.findById(id);
    return this.formatTrackResponse(track);
  }

  /**
   * Get tracks by training ID (Super Admin only)
   */
  @Get('training/:trainingId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'trainingId',
    description: 'Training ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get tracks by training ID',
    description: 'Only super_admin can retrieve tracks for a training',
  })
  @ApiResponse({
    status: 200,
    description: 'List of tracks for the training',
    schema: {
      example: [
        {
          id: 1,
          name: 'Track A',
          trainingId: 1,
        },
        {
          id: 2,
          name: 'Track B',
          trainingId: 1,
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
    description: 'Forbidden - Only super_admin can view tracks',
  })
  async findByTraining(@Param('trainingId', ParseIntPipe) trainingId: number) {
    const tracks = await this.trackService.findByTraining(trainingId);
    return tracks.map(track => this.formatTrackResponse(track));
  }

  /**
   * Update track by ID (Super Admin only)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'Track ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Update track by ID - update name and/or reassign to another training',
    description: 'Only super_admin can update tracks. You can update the track name, reassign it to another training, or do both at the same time.',
  })
  @ApiBody({
    type: UpdateTrackDto,
    description: 'Track update data - provide name and/or trainingId to reassign',
    examples: {
      example1: {
        summary: 'Update track name only',
        value: {
          name: 'Updated Track A',
        },
      },
      example2: {
        summary: 'Reassign track to another training',
        value: {
          trainingId: 2,
        },
      },
      example3: {
        summary: 'Update name and reassign to another training',
        value: {
          name: 'New Track Name',
          trainingId: 3,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Track updated successfully',
    schema: {
      example: {
        id: 1,
        name: 'Updated Track A',
        trainingId: 3,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid track name or training ID',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can update tracks',
  })
  @ApiResponse({
    status: 404,
    description: 'Track or training not found',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTrackDto: UpdateTrackDto,
  ) {
    const track = await this.trackService.update(id, updateTrackDto);
    return this.formatTrackResponse(track);
  }

  /**
   * Delete track by ID (Super Admin only)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'Track ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Delete track by ID',
    description: 'Only super_admin can delete tracks',
  })
  @ApiResponse({
    status: 200,
    description: 'Track deleted successfully',
    schema: {
      example: {
        message: 'Track with ID 1 deleted successfully',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can delete tracks',
  })
  @ApiResponse({
    status: 404,
    description: 'Track not found',
  })
  async delete(@Param('id', ParseIntPipe) id: number) {
    return this.trackService.delete(id);
  }
}
