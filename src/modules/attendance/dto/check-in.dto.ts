import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class CheckInDto {
  @IsNotEmpty({ message: 'Student ID is required' })
  studentId: number;

  @IsNotEmpty({ message: 'Track ID is required' })
  trackId: number;
}
