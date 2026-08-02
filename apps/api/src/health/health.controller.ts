import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PostgresHealthIndicator } from './indicators/postgres-health.indicator.js';
import { RedisHealthIndicator } from './indicators/redis-health.indicator.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly postgresHealth: PostgresHealthIndicator,
    private readonly redisHealth: RedisHealthIndicator,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Liveness check — always returns 200 if process is running' })
  @ApiResponse({ status: 200, description: 'Process is alive' })
  liveness(): { status: string; timestamp: string; version: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: process.env['npm_package_version'] ?? '0.0.1',
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness check — verifies DB and Redis connectivity' })
  @ApiResponse({ status: 200, description: 'All checks passed' })
  @ApiResponse({ status: 503, description: 'One or more checks failed' })
  async readiness(): Promise<{
    status: string;
    timestamp: string;
    checks: Record<string, { status: string; latencyMs?: number; message?: string }>;
  }> {
    const [pgResult, redisResult] = await Promise.all([
      this.postgresHealth.check(),
      this.redisHealth.check(),
    ]);

    const checks = {
      database: pgResult,
      redis: redisResult,
    };

    const allHealthy = Object.values(checks).every((c) => c.status === 'ok');

    if (!allHealthy) {
      throw new ServiceUnavailableException({
        status: 'not_ready',
        timestamp: new Date().toISOString(),
        checks,
      });
    }

    return {
      status: 'ready',
      timestamp: new Date().toISOString(),
      checks,
    };
  }
}
