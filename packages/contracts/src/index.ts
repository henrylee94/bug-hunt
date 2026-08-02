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
  'REJECTED',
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

// ─── User ──────────────────────────────────────────────────────────
export interface UserProfile {
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
}

export interface UserPublic {
  id: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  createdAt: string;
}

export interface UserWithProfile extends UserPublic {
  profile: UserProfile;
}

// ─── Session ───────────────────────────────────────────────────────
export const SESSION_REVOKED_REASONS = [
  'USER_LOGOUT',
  'ADMIN_REVOKED',
  'PASSWORD_RESET',
  'TOKEN_REUSE',
  'EXPIRED',
  'ROTATED',
  'USER_REVOKED',
  'USER_REVOKED_ALL',
] as const;

export type SessionRevokedReason = (typeof SESSION_REVOKED_REASONS)[number];

export interface SessionInfo {
  id: string;
  userId: string;
  deviceLabel: string;
  userAgentSummary: string;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  revokedAt: string | null;
  revokedReason: SessionRevokedReason | null;
  isCurrent: boolean;
}

// ─── Auth Responses ────────────────────────────────────────────────
export interface AuthTokens {
  accessToken: string;
}

export interface AuthLoginResponse {
  accessToken: string;
  user: UserPublic;
}

export interface AuthRegisterResponse {
  userId: string;
  message: string;
}

// ─── Challenge ─────────────────────────────────────────────────────
export interface ChallengePublic {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  state: ChallengeState;
  authorId: string;
  reviewerId: string | null;
  currentRevisionId: string | null;
  categoryId: string | null;
  publishedAt: string | null;
  scheduledFor: string | null;
  revisionNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChallengeRevisionPublic {
  id: string;
  challengeId: string;
  revisionNumber: number;
  problemStatement: string;
  language: string;
  code: string;
  difficulty: Difficulty;
  categoryId: string | null;
  metadata: Record<string, unknown> | null;
  authorId: string;
  createdAt: string;
}

export interface ChallengeOptionPublic {
  id: string;
  revisionId: string;
  displayOrder: number;
  label: string;
  code: string;
  explanation: string;
  // NOTE: isCorrect is NEVER exposed to clients before submission
}

export interface CategoryPublic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
}

export interface TagPublic {
  id: string;
  name: string;
  slug: string;
}

// ─── Attempt ──────────────────────────────────────────────────────
export interface AttemptPublic {
  id: string;
  userId: string | null;
  challengeId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  score: number;
  isGuest: boolean;
  timeTaken: number;
  createdAt: string;
}

export interface AttemptResult {
  attempt: AttemptPublic;
  correctOptionId: string | null;
  selectedOptionExplanation: string | null;
  correctOptionExplanation: string | null;
  correctedCode: string | null;
  takeaway: string | null;
  scoringBreakdown: ScoringBreakdown | null;
}

// ─── Scoring ──────────────────────────────────────────────────────
export interface ScoringBreakdown {
  base: number;
  timeBonus: number;
  streakBonus: number;
  difficultyMultiplier: number;
  total: number;
}

// ─── Streak ───────────────────────────────────────────────────────
export interface StreakPublic {
  id: string;
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastAttemptDate: string | null;
  updatedAt: string;
}

// ─── Profile ──────────────────────────────────────────────────────
export interface ProfilePublic {
  id: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  createdAt: string;
}

export interface ProfileStats {
  attemptsCount: number;
  correctCount: number;
  accuracy: number;
  currentStreak: number;
  longestStreak: number;
  badges: BadgePublic[];
}

export interface ProfileFull extends ProfilePublic {
  stats: ProfileStats;
}

export interface UpdateProfileInput {
  displayName?: string;
  bio?: string | null;
  avatarUrl?: string | null;
  isPublic?: boolean;
}

// ─── Leaderboard ──────────────────────────────────────────────────
export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  totalScore: number;
  challengesCompleted: number;
}

export type LeaderboardPeriod = 'weekly' | 'all-time';

export interface LeaderboardResponse {
  period: LeaderboardPeriod;
  entries: LeaderboardEntry[];
  total: number;
}

export interface UserRank {
  rank: number;
  totalScore: number;
  challengesCompleted: number;
  period: LeaderboardPeriod;
}

// ─── Badge ────────────────────────────────────────────────────────
export interface BadgePublic {
  id: string;
  name: string;
  displayName: string;
  description: string;
  iconUrl: string | null;
  criteria: string;
}

export interface UserBadgePublic {
  badge: BadgePublic;
  awardedAt: string;
}

// ─── Audit ───────────────────────────────────────────────────────
export interface AuditLog {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

// ─── Notifications ───────────────────────────────────────────────
export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

// ─── Admin ───────────────────────────────────────────────────────
export interface AdminStats {
  totalUsers: number;
  totalChallenges: number;
  publishedChallenges: number;
  totalAttempts: number;
  correctAttempts: number;
  activeUsersLast7Days: number;
  openReports: number;
  auditLogEntries: number;
}
