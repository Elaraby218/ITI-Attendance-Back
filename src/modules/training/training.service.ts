import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Training } from '../../entities/training.entity';
import { User } from '../../entities/user.entity';
import { CreateTrainingDto, UpdateTrainingDto } from './dto';

@Injectable()
export class TrainingService {
  constructor(
    @InjectRepository(Training)
    private trainingRepository: Repository<Training>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * Create a new training
   * @param createTrainingDto - Training data with admin_id
   * @returns Created training with admin details
   */
  async create(createTrainingDto: CreateTrainingDto): Promise<Training> {
    // Verify admin exists and has training_admin or super_admin role
    const admin = await this.userRepository.findOne({
      where: { id: createTrainingDto.admin_id },
    });

    if (!admin) {
      throw new NotFoundException(
        `Admin with ID ${createTrainingDto.admin_id} not found`,
      );
    }

    if (admin.role !== 'training_admin' && admin.role !== 'super_admin') {
      throw new BadRequestException(
        `User with ID ${createTrainingDto.admin_id} must have training_admin or super_admin role`,
      );
    }

    // Create training
    const training = this.trainingRepository.create({
      name: createTrainingDto.name,
      admin_id: createTrainingDto.admin_id,
    });

    // Save and reload with relations
    const savedTraining = await this.trainingRepository.save(training);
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

    if (updateTrainingDto.admin_id) {
      const admin = await this.userRepository.findOne({
        where: { id: updateTrainingDto.admin_id },
      });

      if (!admin) {
        throw new NotFoundException(
          `Admin with ID ${updateTrainingDto.admin_id} not found`,
        );
      }

      if (admin.role !== 'training_admin' && admin.role !== 'super_admin') {
        throw new BadRequestException(
          `User with ID ${updateTrainingDto.admin_id} must have training_admin or super_admin role`,
        );
      }

      training.admin_id = updateTrainingDto.admin_id;
      training.admin = admin;
    }

    await this.trainingRepository.save(training);
    return this.findById(id);
  }

  /**
   * Delete training by ID
   * @param id - Training ID
   * @returns Success message
   */
  async delete(id: number): Promise<{ message: string }> {
    const training = await this.findById(id);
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
      where: { admin_id: adminId },
      relations: ['admin'],
      order: { created_at: 'DESC' },
    });
  }
}
