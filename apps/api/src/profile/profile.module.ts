import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { Streak } from '../streaks/entities/streak.entity.js';
import { UserBadge } from '../badges/entities/user-badge.entity.js';
import { ProfileController } from './profile.controller.js';
import { ProfileService } from './profile.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Attempt, Streak, UserBadge])],
  controllers: [ProfileController],
  providers: [ProfileService],
  exports: [ProfileService],
})
export class ProfileModule {}
