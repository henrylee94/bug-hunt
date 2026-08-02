import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { PostgresHealthIndicator } from './indicators/postgres-health.indicator.js';
import { RedisHealthIndicator } from './indicators/redis-health.indicator.js';

@Module({
  controllers: [HealthController],
  providers: [PostgresHealthIndicator, RedisHealthIndicator],
  exports: [PostgresHealthIndicator, RedisHealthIndicator],
})
export class HealthModule {}
