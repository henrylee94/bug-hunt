/**
 * Per-endpoint rate limit configurations.
 *
 * ttl: time window in milliseconds
 * limit: max requests per window per IP
 */
export const RATE_LIMITS = {
  /** Login: 5 attempts per minute per IP */
  LOGIN: { ttl: 60_000, limit: 5 },

  /** Registration: 3 per hour per IP */
  REGISTER: { ttl: 3_600_000, limit: 3 },

  /** Password reset: 3 per hour per IP */
  PASSWORD_RESET: { ttl: 3_600_000, limit: 3 },

  /** Token refresh: 30 per minute per IP */
  TOKEN_REFRESH: { ttl: 60_000, limit: 30 },

  /** Attempt submission: 10 per minute per user */
  ATTEMPT_SUBMIT: { ttl: 60_000, limit: 10 },

  /** General API: 100 per minute per IP */
  GENERAL: { ttl: 60_000, limit: 100 },

  /** Report creation: 5 per hour per user */
  REPORT_CREATE: { ttl: 3_600_000, limit: 5 },
} as const;

export type RateLimitKey = keyof typeof RATE_LIMITS;
