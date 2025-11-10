import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateAdminControlDto {
  @IsNotEmpty({ message: 'is_attendance_open is required' })
  @IsBoolean({ message: 'is_attendance_open must be a boolean value' })
  is_attendance_open: boolean;
}
