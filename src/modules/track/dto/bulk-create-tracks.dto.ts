import { IsString, IsNotEmpty, MinLength, IsNumber, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class BulkCreateTracksDto {
  @ApiProperty({
    example: 1,
    description: 'ID of the training that all tracks belong to',
  })
  @IsNotEmpty({ message: 'Training ID is required' })
  @IsNumber({}, { message: 'Training ID must be a number' })
  training_id: number;

  @ApiProperty({
    type: [String],
    description: 'List of track names to create',
    example: ['Track A', 'Track B', 'Track C'],
  })
  @IsNotEmpty({ message: 'Track names are required' })
  @IsArray({ message: 'Track names must be an array' })
  @Type(() => String)
  track_names: string[];
}
