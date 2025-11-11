import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Student } from '../../entities/student.entity';
import { Track } from '../../entities/track.entity';
import { CreateStudentDto, UpdateStudentDto } from './dto';
import { BarcodeUtil } from '../../common/utils/barcode.util';

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
    @InjectRepository(Track)
    private trackRepository: Repository<Track>,
  ) {}

  /**
   * Create a new student
   * Generates QR code and barcode based on national_id
   */
  async create(createStudentDto: CreateStudentDto): Promise<Student> {
    const { trackId, national_id, email, name } = createStudentDto;

    // Validate track exists
    const track = await this.trackRepository.findOne({
      where: { id: trackId },
    });

    if (!track) {
      throw new NotFoundException(
        `Track with ID ${trackId} not found`,
      );
    }

    // Check if student with this national_id already exists
    const existingStudent = await this.studentRepository.findOne({
      where: { national_id },
    });

    if (existingStudent) {
      throw new ConflictException(
        `Student with national ID ${national_id} already exists`,
      );
    }

    // Check if student with this email already exists
    const existingEmail = await this.studentRepository.findOne({
      where: { email },
    });

    if (existingEmail) {
      throw new ConflictException(
        `Student with email ${email} already exists`,
      );
    }

    try {
      // Generate QR code and barcode from national_id
      const { qr_code, barcode } = await BarcodeUtil.generateBoth(national_id);

      // Create new student
      const student = this.studentRepository.create({
        name: name.trim(),
        email: email.trim(),
        national_id,
        track,
        qr_code,
        barcode,
      });

      return await this.studentRepository.save(student);
    } catch (error) {
      if (error instanceof ConflictException || error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(
        `Failed to create student: ${error.message}`,
      );
    }
  }

  /**
   * Get all students
   */
  async findAll(): Promise<Student[]> {
    return await this.studentRepository.find({
      relations: ['track'],
    });
  }

  /**
   * Get student by ID
   */
  async findById(id: number): Promise<Student> {
    const student = await this.studentRepository.findOne({
      where: { id },
      relations: ['track'],
    });

    if (!student) {
      throw new NotFoundException(`Student with ID ${id} not found`);
    }

    return student;
  }

  /**
   * Get students by track ID
   */
  async findByTrack(trackId: number): Promise<Student[]> {
    return await this.studentRepository.find({
      where: { track: { id: trackId } },
      relations: ['track'],
    });
  }

  /**
   * Update student
   */
  async update(id: number, updateStudentDto: UpdateStudentDto): Promise<Student> {
    const student = await this.findById(id);

    // Check email uniqueness if email is being updated
    if (updateStudentDto.email && updateStudentDto.email !== student.email) {
      const existingEmail = await this.studentRepository.findOne({
        where: { email: updateStudentDto.email },
      });

      if (existingEmail) {
        throw new ConflictException(
          `Student with email ${updateStudentDto.email} already exists`,
        );
      }
    }

    // Check national_id uniqueness if national_id is being updated
    if (updateStudentDto.national_id && updateStudentDto.national_id !== student.national_id) {
      const existingNationalId = await this.studentRepository.findOne({
        where: { national_id: updateStudentDto.national_id },
      });

      if (existingNationalId) {
        throw new ConflictException(
          `Student with national ID ${updateStudentDto.national_id} already exists`,
        );
      }

      // Regenerate QR code and barcode if national_id changes
      try {
        const { qr_code, barcode } = await BarcodeUtil.generateBoth(
          updateStudentDto.national_id,
        );
        student.qr_code = qr_code;
        student.barcode = barcode;
      } catch (error) {
        throw new BadRequestException(
          `Failed to regenerate barcode: ${error.message}`,
        );
      }
    }

    // Validate track if trackId is being updated
    if (updateStudentDto.trackId && updateStudentDto.trackId !== student.track.id) {
      const track = await this.trackRepository.findOne({
        where: { id: updateStudentDto.trackId },
      });

      if (!track) {
        throw new NotFoundException(
          `Track with ID ${updateStudentDto.trackId} not found`,
        );
      }

      student.track = track;
    }

    // Update student
    Object.assign(student, {
      ...updateStudentDto,
      name: updateStudentDto.name?.trim(),
      email: updateStudentDto.email?.trim(),
    });

    return await this.studentRepository.save(student);
  }

  /**
   * Delete student
   */
  async delete(id: number): Promise<{ message: string }> {
    const student = await this.findById(id);
    await this.studentRepository.remove(student);
    return { message: `Student with ID ${id} deleted successfully` };
  }
}
