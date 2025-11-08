import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../../entities/user.entity';
import { UsersService } from './users.service';
import { AuthController } from './auth.controller';
import { UserController } from './user.controller';
import { AuthService } from '../auth/auth.service';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '3600s' }, // 1 hour
    }),
  ],
  providers: [UsersService, AuthService],
  controllers: [AuthController, UserController],
  exports: [UsersService, AuthService],
})
export class UsersModule {}
