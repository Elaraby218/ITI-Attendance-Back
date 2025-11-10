import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class SearchStudentDto {
  @IsNotEmpty({ message: 'National ID is required' })
  @IsString()
  @Length(14, 14, { message: 'National ID must be exactly 14 characters' })
  @Matches(/^\d{14}$/, { message: 'National ID must contain only digits' })
  national_id: string;
}
