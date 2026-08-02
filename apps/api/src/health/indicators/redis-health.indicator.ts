import { Injectable, Optional } from '@nestjs/common';

export interface HealthCheckResult {
  status: 'ok' | 'error';
  latencyMs?: number;
  message?: string;
}

/**
 * Redis health indicator.
 * In v1, Redis is optional — if no connection is configured, reports as healthy.
 */
@Injectable()
export class RedisHealthIndicator {
  constructor(@Optional() private readonly redisClient?: unknown) {}

  async check(): Promise<HealthCheckResult> {
    if (!this.redisClient) {
      return { status: 'ok', message: 'Redis not configured (optional in v1)' };
    }

    try {
      const start = Date.now();
      const client = this.redisClient as { ping(): Promise<string> };
      await client.ping();
      const latencyMs = Date.now() - start;
      return { status: 'ok', latencyMs };
    } catch (error) {
      return {
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
