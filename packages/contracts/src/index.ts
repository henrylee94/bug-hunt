// ─── Game Categories ────────────────────────────────────────────────
export const CATEGORIES = [
  'TypeScript',
  'Node.js',
  'NestJS',
  'SQL',
  'Databases',
  'Security',
  'Distributed Systems',
  'Testing',
  'API Design',
  'Performance',
] as const;

export type Category = (typeof CATEGORIES)[number];

// ─── Difficulty ─────────────────────────────────────────────────────
export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

// ─── Challenge Lifecycle ────────────────────────────────────────────
export const CHALLENGE_STATES = [
  'DRAFT',
  'IN_REVIEW',
  'APPROVED',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
] as const;

export type ChallengeState = (typeof CHALLENGE_STATES)[number];

// ─── User Roles ────────────────────────────────────────────────────
export const ROLES = ['MEMBER', 'EDITOR', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

// ─── Report States ─────────────────────────────────────────────────
export const REPORT_STATES = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'] as const;
export type ReportState = (typeof REPORT_STATES)[number];

// ─── Report Types ──────────────────────────────────────────────────
export const REPORT_TYPES = [
  'INACCURATE_ANSWER',
  'UNCLEAR_EXPLANATION',
  'CODE_FORMATTING',
  'DUPLICATE',
  'INAPPROPRIATE_CONTENT',
  'OTHER',
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

// ─── Scoring ───────────────────────────────────────────────────────
export const SCORE_CORRECT = 100;
export const SCORE_FIRST_ATTEMPT_BONUS = 20;
export const SCORE_INCORRECT = 0;

// ─── API Error Codes ───────────────────────────────────────────────
export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

// ─── API Response Envelope ─────────────────────────────────────────
export interface ApiResponse<T> {
  data: T;
}

export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, string[]>;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}
