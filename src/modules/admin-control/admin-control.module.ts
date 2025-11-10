import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminControlService } from './admin-control.service';
import { AdminControlController } from './admin-control.controller';
import { AdminControl } from '../../entities/admin-control.entity';
import { Training } from '../../entities/training.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AdminControl, Training])],
  providers: [AdminControlService],
  controllers: [AdminControlController],
  exports: [AdminControlService],
})
export class AdminControlModule {}
