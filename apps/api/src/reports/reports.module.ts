import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Challenge } from '../challenges/entities/challenge.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Challenge, Attempt, AuditLog])],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
