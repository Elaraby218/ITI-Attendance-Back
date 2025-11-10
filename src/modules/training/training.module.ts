import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrainingService } from './training.service';
import { TrainingController } from './training.controller';
import { Training } from '../../entities/training.entity';
import { User } from '../../entities/user.entity';
import { AdminControl } from '../../entities/admin-control.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Training, User, AdminControl])],
  providers: [TrainingService],
  controllers: [TrainingController],
  exports: [TrainingService],
})
export class TrainingModule {}
