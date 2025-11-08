import { IsString, IsNotEmpty, MinLength, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTrainingDto {
  @ApiProperty({
    example: 'Advanced JavaScript Training',
    description: 'Name of the training program',
  })
  @IsNotEmpty({ message: 'Training name is required' })
  @IsString({ message: 'Training name must be a string' })
  @MinLength(3, { message: 'Training name must be at least 3 characters' })
  name: string;

  @ApiProperty({
    example: 2,
    description: 'ID of the training admin user to assign to this training',
  })
  @IsNotEmpty({ message: 'Training admin ID is required' })
  @IsNumber({}, { message: 'Training admin ID must be a number' })
  admin_id: number;
}
