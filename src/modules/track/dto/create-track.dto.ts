import { IsString, IsNotEmpty, MinLength, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTrackDto {
  @ApiProperty({
    example: 'Track A',
    description: 'Name of the track',
  })
  @IsNotEmpty({ message: 'Track name is required' })
  @IsString({ message: 'Track name must be a string' })
  @MinLength(1, { message: 'Track name must not be empty' })
  name: string;

  @ApiProperty({
    example: 1,
    description: 'ID of the training this track belongs to',
  })
  @IsNotEmpty({ message: 'Training ID is required' })
  @IsNumber({}, { message: 'Training ID must be a number' })
  training_id: number;
}
