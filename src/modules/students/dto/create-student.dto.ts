import { IsNotEmpty, IsString, IsEmail, Length, Matches } from 'class-validator';

export class CreateStudentDto {
  @IsNotEmpty({ message: 'Student name is required' })
  @IsString()
  @Length(1, 100, { message: 'Student name must be between 1 and 100 characters' })
  name: string;

  @IsNotEmpty({ message: 'Email is required' })
  @IsEmail({}, { message: 'Must be a valid email address' })
  email: string;

  @IsNotEmpty({ message: 'National ID is required' })
  @IsString()
  @Length(14, 14, { message: 'National ID must be exactly 14 characters (Egyptian format)' })
  @Matches(/^\d{14}$/, { message: 'National ID must contain only digits' })
  national_id: string;

  @IsNotEmpty({ message: 'Track ID is required' })
  track_id: number;
}
