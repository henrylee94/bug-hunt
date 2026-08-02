import { SetMetadata } from '@nestjs/common';
import { RATE_LIMITS, type RateLimitKey } from '../rate-limit.constants.js';

export const RATE_LIMIT_KEY = 'rate_limit';

export interface RateLimitOptions {
  ttl: number;
  limit: number;
}

/**
 * Apply a named rate limit preset to a route handler.
 *
 * @example
 * @RateLimit('LOGIN')
 * @Post('login')
 * async login() { ... }
 */
export const RateLimit = (key: RateLimitKey) => {
  const config = RATE_LIMITS[key];
  return SetMetadata(RATE_LIMIT_KEY, config);
};

/**
 * Apply a custom rate limit to a route handler.
 *
 * @example
 * @CustomRateLimit({ ttl: 60000, limit: 10 })
 * @Post('custom')
 * async custom() { ... }
 */
export const CustomRateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);
