import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class CheckInDto {
  @IsNotEmpty({ message: 'Student ID is required' })
  student_id: number;

  @IsNotEmpty({ message: 'Track ID is required' })
  track_id: number;
}
