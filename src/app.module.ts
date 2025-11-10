import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { typeOrmConfig } from './config/typeorm.config';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { TrainingModule } from './modules/training/training.module';
import { TrackModule } from './modules/track/track.module';
import { StudentsModule } from './modules/students/students.module';
import { AdminControlModule } from './modules/admin-control/admin-control.module';
import { AttendanceModule } from './modules/attendance/attendance.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(typeOrmConfig),
    PassportModule,
    UsersModule,
    AuthModule,
    TrainingModule,
    TrackModule,
    StudentsModule,
    AdminControlModule,
    AttendanceModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
