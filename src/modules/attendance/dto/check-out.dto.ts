import { IsNotEmpty } from 'class-validator';

export class CheckOutDto {
  @IsNotEmpty({ message: 'Student ID is required' })
  studentId: number;

  @IsNotEmpty({ message: 'Attendance record ID is required' })
  attendance_id: number;
}
