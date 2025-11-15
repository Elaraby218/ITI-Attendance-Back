import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminControl } from '../../entities/admin-control.entity';
import { Training } from '../../entities/training.entity';
import { UpdateAdminControlDto } from './dto';

@Injectable()
export class AdminControlService {
  constructor(
    @InjectRepository(AdminControl)
    private adminControlRepository: Repository<AdminControl>,
    @InjectRepository(Training)
    private trainingRepository: Repository<Training>,
  ) {}

  /**
   * Get AdminControl by training ID
   * @param trainingId - Training ID
   * @returns AdminControl record with training details
   */
  async getByTraining(trainingId: number): Promise<AdminControl> {
    // Verify training exists
    const training = await this.trainingRepository.findOne({
      where: { id: trainingId },
    });

    if (!training) {
      throw new NotFoundException(`Training with ID ${trainingId} not found`);
    }

    // Get AdminControl for this training
    const adminControl = await this.adminControlRepository.findOne({
      where: { training: { id: trainingId } },
      relations: ['training'],
    });

    if (!adminControl) {
      throw new NotFoundException(
        `AdminControl not found for training ID ${trainingId}`,
      );
    }

    return adminControl;
  }

  /**
   * Update AdminControl (open/close attendance)
   * @param trainingId - Training ID
   * @param updateAdminControlDto - Updated admin control data
   * @returns Updated AdminControl record
   */
  async updateByTraining(
    trainingId: number,
    updateAdminControlDto: UpdateAdminControlDto,
  ): Promise<AdminControl> {
    // Verify training exists
    const training = await this.trainingRepository.findOne({
      where: { id: trainingId },
    });

    if (!training) {
      throw new NotFoundException(`Training with ID ${trainingId} not found`);
    }

    // Get AdminControl for this training
    const adminControl = await this.adminControlRepository.findOne({
      where: { training: { id: trainingId } },
      relations: ['training'],
    });

    if (!adminControl) {
      throw new NotFoundException(
        `AdminControl not found for training ID ${trainingId}`,
      );
    }

    try {
      // Update is_attendance_open
      adminControl.is_attendance_open = updateAdminControlDto.is_attendance_open;

      // Save and return
      return await this.adminControlRepository.save(adminControl);
    } catch (error) {
      throw new BadRequestException(
        `Failed to update AdminControl: ${error.message}`,
      );
    }
  }

  /**
   * Open attendance for a training
   * @param trainingId - Training ID
   * @returns Updated AdminControl record with is_attendance_open = true
   */
  async openAttendance(trainingId: number): Promise<AdminControl> {
    return this.updateByTraining(trainingId, { is_attendance_open: true });
  }

  /**
   * Close attendance for a training
   * @param trainingId - Training ID
   * @returns Updated AdminControl record with is_attendance_open = false
   */
  async closeAttendance(trainingId: number): Promise<AdminControl> {
    return this.updateByTraining(trainingId, { is_attendance_open: false });
  }

  /**
   * Get all trainings status
   * @returns Array of all trainings with their attendance control status
   */
  async getAllTrainingsStatus(): Promise<any[]> {
    // Get all AdminControl records with their associated trainings
    const adminControls = await this.adminControlRepository.find({
      relations: ['training'],
      order: { training: { id: 'ASC' } },
    });

    // Format response with training details
    return adminControls.map(control => ({
      id: control.id,
      trainingId: control.training.id,
      trainingName: control.training.name,
      is_attendance_open: control.is_attendance_open,
      updated_at: control.updated_at,
    }));
  }
}
