import { IsNotEmpty, IsNumber } from 'class-validator';

export class TrackAttendanceDto {
  @IsNotEmpty({ message: 'Training ID is required' })
  @IsNumber()
  trainingId: number;

  @IsNotEmpty({ message: 'Track ID is required' })
  @IsNumber()
  trackId: number;
}
