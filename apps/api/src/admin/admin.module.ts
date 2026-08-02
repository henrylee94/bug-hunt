import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Challenge } from '../challenges/entities/challenge.entity.js';
import { Attempt } from '../attempts/entities/attempt.entity.js';
import { AuditLog } from '../audit/entities/audit-log.entity.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { AdminGuard } from './guards/admin.guard.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Challenge, Attempt, AuditLog])],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard],
  exports: [AdminService],
})
export class AdminModule {}
