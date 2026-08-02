import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attempt } from './entities/attempt.entity.js';
import { Challenge } from '../challenges/entities/challenge.entity.js';
import { ChallengeOption } from '../challenges/entities/challenge-option.entity.js';
import { ChallengeRevision } from '../challenges/entities/challenge-revision.entity.js';
import { ChallengeCorrectedCode } from '../challenges/entities/challenge-corrected-code.entity.js';
import { AttemptsController } from './attempts.controller.js';
import { AttemptsService } from './attempts.service.js';
import { AttemptOwnerGuard } from './guards/attempt-owner.guard.js';
import { ScoringModule } from '../scoring/scoring.module.js';
import { StreaksModule } from '../streaks/streaks.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Attempt,
      Challenge,
      ChallengeOption,
      ChallengeRevision,
      ChallengeCorrectedCode,
    ]),
    ScoringModule,
    forwardRef(() => StreaksModule),
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService, AttemptOwnerGuard],
  exports: [AttemptsService],
})
export class AttemptsModule {}
