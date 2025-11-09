import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Track } from '../../entities/track.entity';
import { Training } from '../../entities/training.entity';
import { CreateTrackDto, UpdateTrackDto, BulkCreateTracksDto } from './dto';

@Injectable()
export class TrackService {
  constructor(
    @InjectRepository(Track)
    private trackRepository: Repository<Track>,
    @InjectRepository(Training)
    private trainingRepository: Repository<Training>,
  ) {}

  /**
   * Create a new track
   * @param createTrackDto - Track data with name and training_id
   * @returns Created track with training details
   */
  async create(createTrackDto: CreateTrackDto): Promise<Track> {
    // Verify training exists
    const training = await this.trainingRepository.findOne({
      where: { id: createTrackDto.training_id },
    });

    if (!training) {
      throw new NotFoundException(
        `Training with ID ${createTrackDto.training_id} not found`,
      );
    }

    // Create track
    const track = this.trackRepository.create({
      name: createTrackDto.name,
      training_id: createTrackDto.training_id,
    });

    // Save and reload with relations
    const savedTrack = await this.trackRepository.save(track);
    return this.findById(savedTrack.id);
  }

  /**
   * Create multiple tracks for the same training
   * @param bulkCreateTracksDto - Training ID and array of track names
   * @returns Array of created tracks
   */
  async bulkCreate(bulkCreateTracksDto: BulkCreateTracksDto): Promise<Track[]> {
    // Verify training exists
    const training = await this.trainingRepository.findOne({
      where: { id: bulkCreateTracksDto.training_id },
    });

    if (!training) {
      throw new NotFoundException(
        `Training with ID ${bulkCreateTracksDto.training_id} not found`,
      );
    }

    // Validate track names
    if (!bulkCreateTracksDto.track_names || bulkCreateTracksDto.track_names.length === 0) {
      throw new BadRequestException('At least one track name is required');
    }

    // Create tracks
    const tracks = bulkCreateTracksDto.track_names.map(name =>
      this.trackRepository.create({
        name: name.trim(),
        training_id: bulkCreateTracksDto.training_id,
      }),
    );

    // Save all tracks
    await this.trackRepository.save(tracks);

    // Reload all tracks with relations
    return this.findByTraining(bulkCreateTracksDto.training_id);
  }

  /**
   * Get all tracks
   * @returns List of all tracks with training details
   */
  async findAll(): Promise<Track[]> {
    return this.trackRepository.find({
      relations: ['training'],
      order: { id: 'ASC' },
    });
  }

  /**
   * Get track by ID
   * @param id - Track ID
   * @returns Track with training details
   */
  async findById(id: number): Promise<Track> {
    const track = await this.trackRepository.findOne({
      where: { id },
      relations: ['training'],
    });

    if (!track) {
      throw new NotFoundException(`Track with ID ${id} not found`);
    }

    return track;
  }

  /**
   * Update track by ID
   * @param id - Track ID
   * @param updateTrackDto - Updated track data
   * @returns Updated track with training details
   */
  async update(
    id: number,
    updateTrackDto: UpdateTrackDto,
  ): Promise<Track> {
    const track = await this.findById(id);

    if (updateTrackDto.name) {
      track.name = updateTrackDto.name;
    }

    if (updateTrackDto.training_id) {
      const training = await this.trainingRepository.findOne({
        where: { id: updateTrackDto.training_id },
      });

      if (!training) {
        throw new NotFoundException(
          `Training with ID ${updateTrackDto.training_id} not found`,
        );
      }

      track.training_id = updateTrackDto.training_id;
    }

    await this.trackRepository.save(track);
    return this.findById(id);
  }

  /**
   * Delete track by ID
   * @param id - Track ID
   * @returns Success message
   */
  async delete(id: number): Promise<{ message: string }> {
    const track = await this.findById(id);
    await this.trackRepository.remove(track);
    return { message: `Track with ID ${id} deleted successfully` };
  }

  /**
   * Get tracks by training ID
   * @param trainingId - Training ID
   * @returns List of tracks for the training
   */
  async findByTraining(trainingId: number): Promise<Track[]> {
    return this.trackRepository.find({
      where: { training_id: trainingId },
      relations: ['training'],
      order: { id: 'ASC' },
    });
  }
}
