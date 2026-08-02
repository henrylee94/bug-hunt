import { ValidationPipe as NestValidationPipe } from '@nestjs/common';

/**
 * Global validation pipe with strict settings:
 * - whitelist: strip unknown properties
 * - forbidNonWhitelisted: reject requests with unknown properties
 * - transform: auto-transform payloads to DTO instances
 * - enableImplicitConversion: allow implicit type conversion for primitives
 */
export function createValidationPipe(): NestValidationPipe {
  return new NestValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  });
}
