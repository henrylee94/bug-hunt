import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { setupSwagger } from './swagger.js';
import { createValidationPipe } from './pipes/validation.pipe.js';
import { HttpExceptionFilter, AllExceptionsFilter } from './filters/index.js';
import { TransformResponseInterceptor, TimeoutInterceptor } from './interceptors/index.js';
import { createLogger } from '@bug-hunt/observability';

const appLogger = createLogger('bootstrap');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  // ─── Security ────────────────────────────────────────────────
  const { default: helmet } = await import('helmet');
  const { default: compression } = await import('compression');

  app.use(helmet());
  app.use(compression());

  app.enableCors({
    origin: process.env['API_CORS_ORIGIN'] || 'http://localhost:3000',
    credentials: true,
  });

  // ─── Body size limits ────────────────────────────────────────
  const { json, urlencoded } = await import('express');
  app.use(json({ limit: '1mb' }));
  app.use(urlencoded({ extended: true, limit: '1mb' }));

  // ─── Cookie parsing ──────────────────────────────────────────
  const { default: cookieParser } = await import('cookie-parser');
  app.use(cookieParser());

  // ─── Global prefix ──────────────────────────────────────────
  app.setGlobalPrefix('api/v1');

  // ─── Global pipes ───────────────────────────────────────────
  app.useGlobalPipes(createValidationPipe());

  // ─── Global filters ─────────────────────────────────────────
  app.useGlobalFilters(new AllExceptionsFilter(), new HttpExceptionFilter());

  // ─── Global interceptors ────────────────────────────────────
  app.useGlobalInterceptors(
    new TransformResponseInterceptor(),
    new TimeoutInterceptor(),
  );

  // ─── Swagger ────────────────────────────────────────────────
  setupSwagger(app);

  // ─── Graceful shutdown ──────────────────────────────────────
  app.enableShutdownHooks();

  const port = process.env['API_PORT'] || 4000;
  await app.listen(port);

  appLogger.info(`API server running on port ${port}`, {
    swagger: `http://localhost:${port}/api/docs`,
  });

  Logger.log(
    `🚀 API running on http://localhost:${port}`,
    'Bootstrap',
  );
  Logger.log(
    `📚 Swagger docs at http://localhost:${port}/api/docs`,
    'Bootstrap',
  );
}

bootstrap().catch((err) => {
  console.error('Failed to start API server:', err);
  process.exit(1);
});
