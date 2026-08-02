import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Challenge } from './entities/challenge.entity.js';
import { ChallengeRevision } from './entities/challenge-revision.entity.js';
import { ChallengeOption } from './entities/challenge-option.entity.js';
import { ChallengeCorrectedCode } from './entities/challenge-corrected-code.entity.js';
import { ChallengeTag } from './entities/challenge-tag.entity.js';
import { ChallengesController } from './challenges.controller.js';
import { ChallengesService } from './challenges.service.js';
import { ChallengeAuthorGuard } from './guards/challenge-author.guard.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { TagsModule } from '../tags/tags.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Challenge,
      ChallengeRevision,
      ChallengeOption,
      ChallengeCorrectedCode,
      ChallengeTag,
    ]),
    CategoriesModule,
    TagsModule,
  ],
  controllers: [ChallengesController],
  providers: [ChallengesService, ChallengeAuthorGuard],
  exports: [ChallengesService],
})
export class ChallengesModule {}
