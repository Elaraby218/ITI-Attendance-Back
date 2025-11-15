import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Training } from '../../entities/training.entity';
import { User } from '../../entities/user.entity';
import { AdminControl } from '../../entities/admin-control.entity';
import { CreateTrainingDto, UpdateTrainingDto } from './dto';

@Injectable()
export class TrainingService {
  constructor(
    @InjectRepository(Training)
    private trainingRepository: Repository<Training>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(AdminControl)
    private adminControlRepository: Repository<AdminControl>,
  ) {}

  /**
   * Create a new training
   * @param createTrainingDto - Training data with admin_id
   * @returns Created training with admin details
   */
  async create(createTrainingDto: CreateTrainingDto): Promise<Training> {
    // Verify admin exists and has training_admin or super_admin role
    const admin = await this.userRepository.findOne({
      where: { id: createTrainingDto.adminId },
    });

    if (!admin) {
      throw new NotFoundException(
        `Admin with ID ${createTrainingDto.adminId} not found`,
      );
    }

    if (admin.role !== 'training_admin' && admin.role !== 'super_admin') {
      throw new BadRequestException(
        `User with ID ${createTrainingDto.adminId} must have training_admin or super_admin role`,
      );
    }

    // Create training
    const training = this.trainingRepository.create({
      name: createTrainingDto.name,
      admin,
    });

    // Save training
    const savedTraining = await this.trainingRepository.save(training);

    // Create AdminControl record for this training with is_attendance_open = true by default
    const adminControl = this.adminControlRepository.create({
      training: savedTraining,
      is_attendance_open: true,
    });

    await this.adminControlRepository.save(adminControl);

    // Return training with relations
    return this.findById(savedTraining.id);
  }

  /**
   * Get all trainings
   * @returns List of all trainings with admin details
   */
  async findAll(): Promise<Training[]> {
    return this.trainingRepository.find({
      relations: ['admin'],
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Get training by ID
   * @param id - Training ID
   * @returns Training with admin details
   */
  async findById(id: number): Promise<Training> {
    const training = await this.trainingRepository.findOne({
      where: { id },
      relations: ['admin'],
    });

    if (!training) {
      throw new NotFoundException(`Training with ID ${id} not found`);
    }

    return training;
  }

  /**
   * Update training by ID
   * @param id - Training ID
   * @param updateTrainingDto - Updated training data
   * @returns Updated training with admin details
   */
  async update(
    id: number,
    updateTrainingDto: UpdateTrainingDto,
  ): Promise<Training> {
    const training = await this.findById(id);

    if (updateTrainingDto.name) {
      training.name = updateTrainingDto.name;
    }

    if (updateTrainingDto.adminId) {
      const admin = await this.userRepository.findOne({
        where: { id: updateTrainingDto.adminId },
      });

      if (!admin) {
        throw new NotFoundException(
          `Admin with ID ${updateTrainingDto.adminId} not found`,
        );
      }

      if (admin.role !== 'training_admin' && admin.role !== 'super_admin') {
        throw new BadRequestException(
          `User with ID ${updateTrainingDto.adminId} must have training_admin or super_admin role`,
        );
      }

      training.admin = admin;
    }

    await this.trainingRepository.save(training);
    return this.findById(id);
  }

  /**
   * Delete training by ID
   * Also deletes associated AdminControl record
   * Prevents deletion if training has assigned tracks
   * @param id - Training ID
   * @returns Success message
   */
  async delete(id: number): Promise<{ message: string }> {
    const training = await this.findById(id);

    // Check if training has any assigned tracks
    const trainingWithTracks = await this.trainingRepository.findOne({
      where: { id },
      relations: ['tracks'],
    });

    if (trainingWithTracks && trainingWithTracks.tracks && trainingWithTracks.tracks.length > 0) {
      throw new BadRequestException(
        `Cannot delete training "${training.name}" (ID: ${id}). It has ${trainingWithTracks.tracks.length} assigned track(s). Please delete or reassign all tracks before deleting the training.`,
      );
    }

    // Delete AdminControl record first (cascade or manual)
    await this.adminControlRepository.delete({ training: { id } });

    // Delete training
    await this.trainingRepository.remove(training);
    return { message: `Training with ID ${id} deleted successfully` };
  }

  /**
   * Get trainings assigned to a specific admin
   * @param adminId - Admin user ID
   * @returns List of trainings assigned to the admin
   */
  async findByAdmin(adminId: number): Promise<Training[]> {
    return this.trainingRepository.find({
      where: { admin: { id: adminId } },
      relations: ['admin'],
      order: { created_at: 'DESC' },
    });
  }
}
