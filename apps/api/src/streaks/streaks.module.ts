import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Streak } from './entities/streak.entity.js';
import { StreaksService } from './streaks.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Streak])],
  providers: [StreaksService],
  exports: [StreaksService],
})
export class StreaksModule {}
