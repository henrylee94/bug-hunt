import type { INestApplication } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Bug Hunt API')
    .setDescription(
      `## Daily Code-Debugging Game API

A production-style NestJS API for Bug Hunt — a daily code-debugging game for backend and software engineers.

### Features
- 🔐 JWT authentication with refresh token rotation
- 🧩 Daily coding challenges with multiple-choice answers
- 📊 Scoring with time bonuses and streak multipliers
- 🏆 Leaderboards (daily and all-time)
- 🎖️ Achievement badges
- 📝 Challenge authoring and review workflow

### Authentication
Most endpoints require a Bearer token. Use \`POST /api/v1/auth/login\` to obtain an access token.

### Rate Limiting
Authentication endpoints are rate-limited per IP to prevent brute-force attacks.
    `,
    )
    .setVersion('0.0.1')
    .setContact('Bug Hunt Team', 'https://github.com/henrylee94/bug-hunt', '')
    .setLicense('MIT', 'https://opensource.org/licenses/MIT')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your JWT access token',
        in: 'header',
      },
      'access-token',
    )
    .addTag('auth', 'Authentication and registration')
    .addTag('health', 'Health checks and readiness probes')
    .addTag('challenges', 'Challenge CRUD and review workflow')
    .addTag('attempts', 'Attempt creation and answer submission')
    .addTag('scoring', 'Score calculation and breakdowns')
    .addTag('streaks', 'Daily streak tracking')
    .addTag('leaderboard', 'Rankings and leaderboards')
    .addTag('badges', 'Achievement badges')
    .addTag('profile', 'User profile management')
    .addTag('categories', 'Challenge categories')
    .addTag('tags', 'Challenge tags')
    .addTag('reports', 'Challenge issue reports')
    .addTag('audit', 'Audit log')
    .addTag('admin', 'Admin operations')
    .addTag('notifications', 'User notifications')
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    deepScanRoutes: true,
  });

  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
    },
    customSiteTitle: 'Bug Hunt API Docs',
  });
}
