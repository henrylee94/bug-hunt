import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { ChallengesModule } from './challenges/challenges.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { TagsModule } from './tags/tags.module.js';
import { ScoringModule } from './scoring/scoring.module.js';
import { StreaksModule } from './streaks/streaks.module.js';
import { AttemptsModule } from './attempts/attempts.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { LeaderboardModule } from './leaderboard/leaderboard.module.js';
import { BadgesModule } from './badges/badges.module.js';
import configuration from './config/configuration.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    SessionsModule,
    ChallengesModule,
    CategoriesModule,
    TagsModule,
    ScoringModule,
    StreaksModule,
    AttemptsModule,
    ProfileModule,
    LeaderboardModule,
    BadgesModule,
  ],
})
export class AppModule {}
