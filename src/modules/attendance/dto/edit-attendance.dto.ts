import { IsNumber, IsOptional, IsDateString } from 'class-validator';

export class EditAttendanceDto {
  @IsNumber()
  attendanceId: number;

  @IsOptional()
  @IsDateString()
  check_in_time?: string;

  @IsOptional()
  @IsDateString()
  check_out_time?: string;
}
