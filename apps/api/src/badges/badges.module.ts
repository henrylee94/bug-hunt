import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Badge } from './entities/badge.entity.js';
import { UserBadge } from './entities/user-badge.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { Streak } from '../streaks/entities/streak.entity.js';
import { BadgesController } from './badges.controller.js';
import { BadgesService } from './badges.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Badge, UserBadge, Attempt, Streak])],
  controllers: [BadgesController],
  providers: [BadgesService],
  exports: [BadgesService],
})
export class BadgesModule {}
