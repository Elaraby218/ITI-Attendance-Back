import {
  Controller,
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
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { TimezoneUtil } from '../../common/utils/timezone.util';

@ApiTags('Users')
@Controller('users')
export class UserController {
  constructor(private usersService: UsersService) {}

  /**
   * Format user response
   */
  private formatUserResponse(user: any) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: TimezoneUtil.formatEgyptTime(user.created_at),
    };
  }

  /**
   * Get current user profile
   */
  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    schema: {
      example: {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        role: 'training_admin',
        created_at: '2025-11-08 12:03:10',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  async getProfile(@Request() req: any) {
    const user = await this.usersService.findById(req.user.userId);
    return this.formatUserResponse(user);
  }

  /**
   * Get user by ID (Super Admin only)
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Get user by ID (Super Admin only)',
    description: 'Only super_admin can retrieve other users details',
  })
  @ApiResponse({
    status: 200,
    description: 'User found',
    schema: {
      example: {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        role: 'training_admin',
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
    description: 'Forbidden - Only super_admin can view other users',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getUserById(@Param('id', ParseIntPipe) id: number) {
    const user = await this.usersService.findById(id);
    return this.formatUserResponse(user);
  }

  /**
   * Get all users (Super Admin only)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get all users (Super Admin only)',
    description: 'Only super_admin can view all users',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all users',
    schema: {
      example: [
        {
          id: 1,
          name: 'John Doe',
          email: 'john@example.com',
          role: 'super_admin',
          created_at: '2025-11-08 12:03:10',
        },
        {
          id: 2,
          name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'training_admin',
          created_at: '2025-11-08 11:00:00',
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
    description: 'Forbidden - Only super_admin can view all users',
  })
  async getAllUsers() {
    const users = await this.usersService.findAll();
    return users.map(user => this.formatUserResponse(user));
  }

  /**
   * Update user information
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Update user information (Super Admin only)',
    description: 'Only super_admin can update user information',
  })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
    schema: {
      example: {
        id: 1,
        name: 'John Doe Updated',
        email: 'john.updated@example.com',
        role: 'training_admin',
        created_at: '2025-11-08 12:03:10',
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
    description: 'Forbidden - Only super_admin can update users',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Email already exists',
  })
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    // Check if email is being updated and already exists
    if (updateUserDto.email) {
      const existingUser = await this.usersService.findByEmail(updateUserDto.email);
      if (existingUser && existingUser.id !== id) {
        throw new Error('Email already exists');
      }
    }

    const user = await this.usersService.update(id, updateUserDto);
    return this.formatUserResponse(user);
  }

  /**
   * Get all training admins (Super Admin only)
   */
  @Get('roles/training-admins')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get all training admins (Super Admin only)',
    description: 'Retrieve a list of all training admin users',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all training admins',
    schema: {
      example: [
        {
          id: 2,
          name: 'Ahmed Hassan',
          email: 'ahmed@example.com',
          role: 'training_admin',
          created_at: '2025-11-08 11:00:00',
        },
        {
          id: 3,
          name: 'Sara Mohammed',
          email: 'sara@example.com',
          role: 'training_admin',
          created_at: '2025-11-09 10:30:00',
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
  async getTrainingAdmins() {
    const users = await this.usersService.findTrainingAdmins();
    return users.map(user => this.formatUserResponse(user));
  }

  /**
   * Get all office employees (Super Admin only)
   */
  @Get('roles/office-employees')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @ApiBearerAuth('JWT')
  @ApiOperation({
    summary: 'Get all office employees (Super Admin only)',
    description: 'Retrieve a list of all office employee users',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all office employees',
    schema: {
      example: [
        {
          id: 4,
          name: 'Fatima Ali',
          email: 'fatima@example.com',
          role: 'office_employee',
          created_at: '2025-11-10 09:15:00',
        },
        {
          id: 5,
          name: 'Karim Mohamed',
          email: 'karim@example.com',
          role: 'office_employee',
          created_at: '2025-11-11 14:45:00',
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
  async getOfficeEmployees() {
    const users = await this.usersService.findOfficeEmployees();
    return users.map(user => this.formatUserResponse(user));
  }

  /**
   * Delete user (Super Admin only)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT')
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: 1,
  })
  @ApiOperation({
    summary: 'Delete user (Super Admin only)',
    description: 'Only super_admin can delete users',
  })
  @ApiResponse({
    status: 200,
    description: 'User deleted successfully',
    schema: {
      example: {
        message: 'User with ID 1 deleted successfully',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - HttpOnly cookie is missing or invalid',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Only super_admin can delete users',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async deleteUser(@Param('id', ParseIntPipe) id: number) {
    await this.usersService.remove(id);
    return { message: `User with ID ${id} deleted successfully` };
  }
}
