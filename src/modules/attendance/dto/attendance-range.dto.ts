import { IsOptional, IsDateString } from 'class-validator';

export class AttendanceRangeDto {
  @IsOptional()
  @IsDateString()
  fromDate?: string; // Format: YYYY-MM-DD

  @IsOptional()
  @IsDateString()
  toDate?: string; // Format: YYYY-MM-DD
}
