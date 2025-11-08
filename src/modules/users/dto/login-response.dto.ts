import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty({
    description: 'JWT access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  access_token: string;

  @ApiProperty({
    description: 'Authenticated user information',
    example: {
      id: 1,
      name: 'John Doe',
      email: 'john@example.com',
      role: 'training_admin',
    },
  })
  user: {
    id: number;
    email: string;
    name: string;
    role: string;
  };
}
