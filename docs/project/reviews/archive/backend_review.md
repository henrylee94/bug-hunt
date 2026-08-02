# Backend Review — Bug Hunt API

**Reviewer:** Senior Backend Engineer (Automated)
**Date:** 2026-08-02
**Scope:** `apps/api/src/` — auth, guards, interceptors, pipes, filters, attempts, challenges, scoring, streaks, sessions, users, admin, audit, leaderboard, reports, profile, notifications, health, rate-limit, config
**Spec:** BUG_HUNT_HERMES_PROJECT_SPEC.md

---

## Score: 5/10

The codebase has solid foundations — clean module structure, TypeORM entities with proper indexes, transactional attempt submission, refresh token rotation with reuse detection, and strict DTO validation. However, several critical authorization gaps, a broken refresh-token cookie flow, client-trusted scoring, and incomplete implementations significantly undermine production readiness.

---

## Findings

### Finding 1: Missing Role Guard on Admin-Only Challenge Endpoints

- **Severity:** Critical
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 124–182
  ```typescript
  @Post(':id/review')
  @UseGuards(JwtAuthGuard)  // ← no RolesGuard(ADMIN)
  async review(...) { ... }

  @Post(':id/schedule')
  @UseGuards(JwtAuthGuard)  // ← no RolesGuard(ADMIN)
  async schedule(...) { ... }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard)  // ← no RolesGuard(ADMIN)
  async publish(...) { ... }

  @Post(':id/archive')
  @UseGuards(JwtAuthGuard)  // ← no RolesGuard(ADMIN)
  async archive(...) { ... }
  ```
- **Reason:** Any authenticated MEMBER can call review, schedule, publish, or archive endpoints. The spec requires ADMIN for these operations (§4.6). The `RolesGuard` exists and is functional but is simply not applied here.
- **Recommendation:** Add `@UseGuards(RolesGuard)` with `@Roles('ADMIN')` to review, schedule, publish, and archive routes.

### Finding 2: Missing Role Guard on Challenge Create

- **Severity:** Critical
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 72–82
  ```typescript
  @Post()
  @UseGuards(JwtAuthGuard)  // ← no RolesGuard(EDITOR)
  async create(...) { ... }
  ```
- **Reason:** Any authenticated MEMBER can create challenges. The spec requires EDITOR or ADMIN role (§4.6).
- **Recommendation:** Add `@Roles('EDITOR', 'ADMIN')` with `@UseGuards(RolesGuard)`.

### Finding 3: Client-Controlled `timeTaken` Enables Score Manipulation

- **Severity:** High
- **Evidence:** `apps/api/src/attempts/dto/submit-attempt.dto.ts` lines 17–22
  ```typescript
  @IsInt()
  @Min(0)
  @Max(3600)
  timeTaken!: number;
  ```
  Used in `apps/api/src/scoring/scoring.service.ts` line 48–51:
  ```typescript
  const timeBonus = Math.max(
    0,
    Math.floor(TIME_BONUS_MAX - (timeTaken / maxTime) * TIME_BONUS_MAX),
  );
  ```
- **Reason:** The spec states "timestamp and score generated server-side" (§9). Accepting `timeTaken` from the client allows users to submit `timeTaken: 0` for maximum time bonus on every attempt. This trivially inflates leaderboard scores.
- **Recommendation:** Record `createdAt` on the attempt when the user starts it, compute `timeTaken = now - attempt.createdAt` server-side on submission. Remove `timeTaken` from the DTO or ignore it.

### Finding 4: Refresh Token Never Set as HttpOnly Cookie

- **Severity:** High
- **Evidence:** `apps/api/src/auth/auth.controller.ts` lines 41–60 — login handler:
  ```typescript
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) _res: Response,  // ← passthrough but unused
  ): Promise<ApiEnvelope<AuthLoginResponse>> {
    // ...
    return { data: { accessToken: result.accessToken, user: result.user } };
    // ↑ No res.cookie('refresh_token', ...) call
  }
  ```
  But refresh expects it from cookie (`line 72`):
  ```typescript
  const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
  ```
- **Reason:** The login endpoint generates a refresh token and stores it server-side, but never sends it to the client. The refresh endpoint expects it from an HttpOnly cookie that was never set. The auth flow is broken — clients cannot refresh tokens.
- **Recommendation:** In the login handler, set `res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: true, sameSite: 'strict', maxAge: refreshExpiresInMs })`. Same for the refresh handler.

### Finding 5: Scoring Formula Deviates from Spec

- **Severity:** High
- **Evidence:** `apps/api/src/scoring/scoring.constants.ts` lines 13–36
  ```typescript
  export const BASE_POINTS = 100;
  export const TIME_BONUS_MAX = 50;
  export const STREAK_BONUS_PER_DAY = 10;
  export const STREAK_BONUS_MAX = 50;
  export const DIFFICULTY_MULTIPLIERS = { EASY: 1.0, MEDIUM: 1.5, HARD: 2.0, EXPERT: 3.0 };
  ```
  Spec (§4.5): `Correct answer: 100, First-attempt correct: +20, Incorrect: 0, No time bonus in version 1`.
- **Reason:** The implementation adds time bonuses, streak bonuses, and difficulty multipliers that the spec explicitly excludes for v1. This changes the game's competitive balance and leaderboard rankings.
- **Recommendation:** Align with spec: `score = isCorrect ? (100 + (isFirstAttempt ? 20 : 0)) : 0`. The scoring service can be extended in v2.

### Finding 6: Leaderboard N+1 Query

- **Severity:** High
- **Evidence:** `apps/api/src/leaderboard/leaderboard.service.ts` lines 108–122
  ```typescript
  for (let i = 0; i < rawEntries.length; i++) {
    const raw = rawEntries[i]!;
    const user = await this.userRepo.findOneBy({ id: raw.userId }); // ← N queries
    // ...
  }
  ```
- **Reason:** For a leaderboard page of 50 entries, this executes 50 additional queries. At scale, this will cause severe latency. The `LeaderboardEntry` entity already exists with denormalized `displayName` — it should be used, or a JOIN should replace the loop.
- **Recommendation:** Use `createQueryBuilder` with a JOIN on the users table, or query the `leaderboard_entries` entity directly if it's kept in sync.

### Finding 7: Audit Interceptor Never Captures State Changes

- **Severity:** Medium
- **Evidence:** `apps/api/src/audit/audit.interceptor.ts` lines 61–77
  ```typescript
  tap(() => {
    this.auditService.logAction({
      // ...
      before: null,  // ← always null
      after: null,   // ← always null
    }).catch(() => {});
  }),
  ```
- **Reason:** The spec requires audit logs for role changes, publish/unpublish, suspension, etc. with before/after state (§13). The interceptor logs the action but never captures what changed. The `AdminService.updateUserRole` does capture before/after manually, but the interceptor pattern is misleading.
- **Recommendation:** Either make the interceptor useful (capture response data as `after`) or remove it and rely on explicit audit calls in services where state actually changes. The fire-and-forget `.catch(() => {})` also silently swallows failures.

### Finding 8: `createAttempt` Does Not Validate Option Count at DTO Level

- **Severity:** Medium
- **Evidence:** `apps/api/src/challenges/dto/create-challenge.dto.ts` line 110
  ```typescript
  @MinLength(2)
  options!: CreateOptionDto[];
  ```
  But `CreateOptionDto` has no `@MaxLength` and no validation that exactly one `isCorrect: true` exists.
- **Reason:** The spec requires "exactly one correct option validated before publish" (§11). While `validateForPublish` checks this server-side, the DTO allows creating a challenge with 0 correct options or 100 options. Early validation prevents wasted database writes.
- **Recommendation:** Add a custom validator to `CreateChallengeDto` that enforces `options.filter(o => o.isCorrect).length === 1` and `options.length <= 5`.

### Finding 9: Challenge List Endpoint Exposes All States Publicly

- **Severity:** Medium
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 39–56
  ```typescript
  @Get()
  @ApiOperation({ summary: 'List challenges with filters and pagination' })
  async findAll(@Query() query: ListChallengesDto) { ... }
  ```
  No guard. `ListChallengesDto` accepts any `ChallengeState` including `DRAFT`, `IN_REVIEW`, `REJECTED`.
- **Reason:** Unauthenticated users can list draft and in-review challenges by passing `state=DRAFT`. The spec says "drafts inaccessible publicly" (§9).
- **Recommendation:** Without authentication, default filter to `state=PUBLISHED`. Only authenticated EDITOR/ADMIN can filter by other states.

### Finding 10: `sessions.cleanupExpired` Uses Incorrect Delete Criteria

- **Severity:** Medium
- **Evidence:** `apps/api/src/sessions/sessions.service.ts` lines 97–102
  ```typescript
  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepo.delete({
      expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
    });
    return result.affected ?? 0;
  }
  ```
- **Reason:** This casts `new Date()` to `IsNull` return type, which is nonsensical. The intent is to delete sessions where `expiresAt < now`, but the TypeORM `delete` with `findOneBy`-style criteria doesn't support `<` operators. This method likely deletes nothing or behaves unpredictably.
- **Recommendation:** Use a query builder:
  ```typescript
  await this.sessionRepo.createQueryBuilder()
    .delete()
    .where('expires_at < :now', { now: new Date() })
    .execute();
  ```

### Finding 11: User Entity Missing Suspension Fields

- **Severity:** Medium
- **Evidence:** `apps/api/src/users/entities/user.entity.ts` — no `suspendedAt`, `suspendedReason`, or `isActive` fields.
- **Reason:** The spec requires "suspend users" (§4.6) and "suspension" audit events (§13). The admin controller has no suspend endpoint, and the user entity has no suspension fields. Login doesn't check suspension status.
- **Recommendation:** Add `suspendedAt: Date | null` and `suspendedReason: string | null` to User entity. Add `POST /admin/users/:id/suspend` endpoint. Check suspension in `AuthService.login`.

### Finding 12: Missing `@Throttle` Guard Enforcement

- **Severity:** Medium
- **Evidence:** `apps/api/src/auth/auth.controller.ts` line 32
  ```typescript
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  ```
  `apps/api/src/rate-limit/rate-limit.constants.ts` defines constants but no guard uses them.
- **Reason:** `@Throttle` from `@nestjs/throttler` requires the `ThrottlerGuard` to be applied (globally or per-route). Without it, the decorator is ignored. The custom rate limit constants are defined but not wired to any guard.
- **Recommendation:** Either apply `ThrottlerGuard` globally in `main.ts` or create a custom guard that reads the `@Throttle` metadata. Wire the `RATE_LIMITS` constants to actual enforcement.

### Finding 13: `AllExceptionsFilter` Re-throws HttpExceptions

- **Severity:** Low
- **Evidence:** `apps/api/src/filters/all-exceptions.filter.ts` lines 21–23
  ```typescript
  if (exception instanceof HttpException) {
    throw exception;  // ← re-throw instead of delegating
  }
  ```
- **Reason:** Re-throwing inside a filter is an anti-pattern. NestJS processes filters in order, but re-throwing can cause the exception to be caught by the same filter again or produce unexpected behavior. The intent is clear (delegate to `HttpExceptionFilter`) but the mechanism is fragile.
- **Recommendation:** Use `@Catch()` only for non-HttpException, or check exception type and call `HttpExceptionFilter.catch()` directly, or use `app.useGlobalFilters(new HttpExceptionFilter(), new AllExceptionsFilter())` with `HttpExceptionFilter` listed first (which it is).

### Finding 14: `toPublic` Exposes User Email

- **Severity:** Low
- **Evidence:** `apps/api/src/users/users.service.ts` lines 53–61
  ```typescript
  toPublic(user: User) {
    return {
      id: user.id,
      email: user.email,  // ← included in "public" representation
      role: user.role,
      // ...
    };
  }
  ```
- **Reason:** The method is named `toPublic` but includes the user's email. This is used in the login response. For a "public" representation (e.g., leaderboard, profiles), email should not be included.
- **Recommendation:** Split into `toAuthResponse()` (includes email) and `toPublic()` (excludes email). Use the appropriate one in each context.

### Finding 15: Incomplete Stub Modules

- **Severity:** Low
- **Evidence:** `apps/api/src/badges/badges.service.ts`, `apps/api/src/profile/profile.service.ts`, `apps/api/src/profile/profile.controller.ts`, `apps/api/src/reports/reports.service.ts`, `apps/api/src/notifications/notifications.service.ts` — service files exist but functionality is minimal.
- **Reason:** The spec requires badges (§9), profile editing (§4.4), reports (§4.7), and notifications. These modules exist structurally but lack complete implementations. The `AdminService.getStats` returns `openReports: 0` as a placeholder.
- **Recommendation:** Prioritize completing profile and badges as they are core user-facing features. Reports can follow.

### Finding 16: Hardcoded Default JWT Secret

- **Severity:** Info
- **Evidence:** `apps/api/src/auth/auth.module.ts` line 18 and `apps/api/src/auth/strategies/jwt.strategy.ts` line 25
  ```typescript
  secret: config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me'
  ```
- **Reason:** If the config key is missing or misconfigured, the app silently falls back to a well-known secret. In production, this would allow anyone to forge JWTs.
- **Recommendation:** Throw on startup if `jwt.accessSecret` is not set in production:
  ```typescript
  const secret = config.getOrThrow<string>('jwt.accessSecret');
  ```

---

## Summary

| Category | Status |
|---|---|
| Auth (JWT, refresh, sessions) | ⚠️ Rotation implemented, but cookie flow broken |
| RBAC / Permissions | ❌ Guards exist but not applied to admin endpoints |
| DTOs / Validation | ✅ Strict whitelist, forbidNonWhitelisted, transform |
| Error Handling | ✅ Structured error envelope with stable codes |
| Entities / Indexes | ✅ Proper indexes, constraints, cascades |
| Transactions | ✅ Used in attempts and challenge creation |
| Idempotency | ✅ Attempt creation is idempotent |
| Concurrency | ⚠️ No optimistic locking on challenge/attempt updates |
| Performance | ❌ N+1 in leaderboard, no caching |
| Logging / Audit | ⚠️ Structure exists, but interceptor captures no state |
| Config | ⚠️ Hardcoded fallbacks, no startup validation |
| NestJS Best Practices | ✅ Clean module boundaries, DI, pipes, filters, interceptors |

---

## Recommendations (Prioritized)

1. **[Critical]** Add `RolesGuard` + `@Roles('ADMIN')` to review/schedule/publish/archive endpoints
2. **[Critical]** Add `RolesGuard` + `@Roles('EDITOR', 'ADMIN')` to challenge create endpoint
3. **[High]** Set refresh token as HttpOnly Secure SameSite cookie in login and refresh handlers
4. **[High]** Compute `timeTaken` server-side; remove from client DTO
5. **[High]** Align scoring formula with spec (100 + 20 first-attempt, no time/difficulty bonuses for v1)
6. **[High]** Fix leaderboard N+1 with JOIN or denormalized leaderboard table
7. **[Medium]** Fix `cleanupExpired` session deletion query
8. **[Medium]** Add user suspension fields and endpoint
9. **[Medium]** Wire `@Throttle` decorators to actual `ThrottlerGuard`
10. **[Medium]** Filter public challenge list to `PUBLISHED` only for unauthenticated users
11. **[Medium]** Validate exactly one correct option at DTO level
12. **[Low]** Split `toPublic` into auth response vs public representation
13. **[Low]** Fix `AllExceptionsFilter` re-throw pattern
14. **[Low]** Complete stub modules (badges, profile, reports)
15. **[Info]** Use `config.getOrThrow` for JWT secrets in production
