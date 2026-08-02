# Validation Report — Security, Backend & Architecture Reviews

**Validator:** Automated Code Validation Agent
**Date:** 2026-08-02
**Method:** Every finding checked line-by-line against actual source code
**Reviews Validated:** security_review.md, backend_review.md, architecture_review.md

---

## Security Review — Validated Findings

### Finding 1: Privilege Escalation — Any User Can Perform Admin Actions
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 124-182. Verified: `@Post(':id/review')` (line 124), `@Post(':id/schedule')` (line 138), `@Post(':id/publish')` (line 156), `@Post(':id/archive')` (line 170) all use only `@UseGuards(JwtAuthGuard)`. No `RolesGuard`, no `@Roles()`. Confirmed `RolesGuard` exists at `apps/api/src/auth/guards/roles.guard.ts` and IS used on audit controller (line 15-16 of audit.controller.ts) and reports controller — but NOT on challenge admin endpoints.
- **Explanation:** The review is exactly correct. Any authenticated MEMBER can call these endpoints. The RolesGuard exists and works elsewhere but is not applied here.
- **Recommended action:** Add `@UseGuards(RolesGuard)` with `@Roles('ADMIN')` to review, schedule, publish, and archive routes.

### Finding 2: Privilege Escalation — Any User Can Create Challenges
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 72-82. `@Post()` uses only `@UseGuards(JwtAuthGuard)`. No `RolesGuard` or `@Roles('EDITOR', 'ADMIN')`.
- **Explanation:** The review is correct. Any authenticated MEMBER can create challenges. The Swagger annotation says "EDITOR/ADMIN" but no guard enforces this.
- **Recommended action:** Add `@UseGuards(RolesGuard)` with `@Roles('EDITOR', 'ADMIN')`.

### Finding 3: Insecure JWT Secret Fallback
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:**
  - `apps/api/src/auth/auth.module.ts` line 18: `config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me'`
  - `apps/api/src/auth/strategies/jwt.strategy.ts` line 25: `config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me'`
  - `docker-compose.yml` line 67: `JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET:-change-me-in-production}`
- **Explanation:** Exactly as described. If the env var is missing, the app silently uses a well-known fallback secret.
- **Recommended action:** Use `config.getOrThrow('jwt.accessSecret')` and validate strength on startup.

### Finding 4: Refresh Token Cookie Never Set — Broken Auth Flow
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** `apps/api/src/auth/auth.controller.ts` lines 41-60: The login handler has `@Res({ passthrough: true }) _res: Response` (line 48, prefixed with `_` meaning unused) and returns `{ data: { accessToken, user } }` without setting any cookie. But line 72 reads `(req.cookies as Record<string, string>)?.['refresh_token'] ?? ''`. No `cookie-parser` middleware is configured in main.ts (confirmed: zero matches for cookie/cookieParser). The logout handler at line 91 calls `res.clearCookie('refresh_token')` — but the cookie was never set.
- **Explanation:** The refresh token flow is completely broken. The token is generated and stored server-side but never delivered to the client. Additionally, without `cookie-parser`, `req.cookies` would be undefined.
- **Recommended action:** Add cookie-parser middleware, set refresh token as HttpOnly cookie in login/refresh handlers.

### Finding 5: No Rate Limiting Enforcement — Brute Force Protection Ineffective
- **Status:** FALSE_POSITIVE
- **Severity:** Medium (reassessed from High)
- **Evidence:** `apps/api/src/rate-limit/rate-limit.module.ts` lines 19-22: `ThrottlerGuard` IS provided as `APP_GUARD`:
  ```typescript
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
  ```
  And `RateLimitModule` IS imported in `app.module.ts` line 31. The `@Throttle` decorators on auth.controller.ts (lines 32, 42) are therefore enforced by the global `ThrottlerGuard`.
- **Explanation:** The review incorrectly claims `ThrottlerGuard` is not applied. It IS applied globally via `APP_GUARD` in the RateLimitModule. The `@Throttle` decorators are NOT inert — they are functional. However, the custom `RATE_LIMITS` constants (LOGIN, REGISTER, etc.) are defined but the ThrottlerModule only uses `GENERAL` limits (100/min). The per-endpoint `@Throttle` decorators override the global default for those specific routes, which works correctly with `@nestjs/throttler`.
- **Recommended action:** The finding is a false positive. Rate limiting IS enforced. Minor improvement: ensure the per-endpoint constants match between `rate-limit.constants.ts` and the `@Throttle` decorator values.

### Finding 6: Challenge List Exposes Internal States to Unauthenticated Users
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 39-56: `@Get()` has no guard. `ListChallengesDto` accepts `@IsEnum(CHALLENGE_STATES)` which includes `DRAFT`, `IN_REVIEW`, `REJECTED`. Unauthenticated users can query `state=DRAFT`.
- **Explanation:** Exactly as described. No guard, no default filter to PUBLISHED only.
- **Recommended action:** Without auth, force `state=PUBLISHED` filter. Only EDITOR/ADMIN can query other states.

### Finding 7: Client-Controlled Score Input
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/attempts/dto/submit-attempt.dto.ts` lines 19-22: `timeTaken` accepts `@IsInt() @Min(0) @Max(3600)`. `apps/api/src/scoring/scoring.service.ts` lines 48-51: `timeBonus = Math.max(0, Math.floor(TIME_BONUS_MAX - (timeTaken / maxTime) * TIME_BONUS_MAX))` — submitting `timeTaken: 0` gives maximum time bonus.
- **Explanation:** Correct. Client can submit `timeTaken: 0` for guaranteed maximum time bonus. The contracts package defines `SCORE_CORRECT = 100` and `SCORE_FIRST_ATTEMPT_BONUS = 20` (no time bonus in spec).
- **Recommended action:** Compute time server-side from attempt creation timestamp.

### Finding 8: Docker Compose Exposes Database and Redis Ports
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `docker-compose.yml` lines 8-9: `ports: - "5432:5432"` for postgres. Lines 27-28: `ports: - "6379:6379"` for redis. No `127.0.0.1` binding.
- **Explanation:** Correct. Both services are exposed on all interfaces with no authentication (redis has no password configured).
- **Recommended action:** Remove ports or bind to `127.0.0.1:5432:5432`.

### Finding 9: No CSRF Protection for Cookie-Based Auth
- **Status:** NOT_APPLICABLE
- **Severity:** Info (reassessed from Medium)
- **Evidence:** Refresh token cookie is never set (Finding 4 confirmed broken). Without cookies being set, CSRF on cookie-based auth endpoints is not currently exploitable. The logout handler does call `clearCookie` but no cookie exists to clear.
- **Explanation:** CSRF protection is moot when the cookie flow itself is broken. If/when the cookie flow is fixed, this becomes relevant.
- **Recommended action:** Address when fixing Finding 4. Add `sameSite: 'strict'` on auth cookies at that time.

### Finding 10: Missing Password and Account Security Features
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/auth/dto/register.dto.ts`: Only `@MinLength(8)` for password (no complexity). Zero matches for `forgot-password`, `reset-password`, `passwordReset` across entire `apps/api/src/`. No email verification flow beyond the user entity's `emailVerified` boolean.
- **Explanation:** Correct. No password reset flow, no email verification flow, minimal password policy.
- **Recommended action:** Implement password reset with expiring tokens. Add complexity validation.

### Finding 11: Audit Log Missing Before/After State on Interceptor
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/audit/audit.interceptor.ts` lines 70-71: `before: null, after: null` — always null. Lines 75-76: `.catch(() => {})` silently swallows failures. However, note that `AdminService.updateUserRole` (admin.service.ts lines 125-134) DOES manually capture before/after state in its own audit call — so the interceptor pattern is misleading but not the only audit mechanism.
- **Explanation:** The interceptor is correct — it captures no state. But the review slightly understates by not noting that admin service does manual audit with state. The interceptor is still largely useless.
- **Recommended action:** Either make interceptor capture response data or remove it. Don't silently swallow failures.

### Finding 12: ipAddress Column Too Short for IPv6
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/api/src/audit/entities/audit-log.entity.ts` line 37: `@Column({ type: 'varchar', length: 45, nullable: true, name: 'ip_address' })`. IPv6 max is 45 chars (8 groups × 4 hex + 7 colons + brackets = 45). But the interceptor at line 56 does `(request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()` — it already parses and takes only the FIRST IP, so the multi-proxy concatenation issue described in the review is already handled.
- **Explanation:** The column length of 45 is sufficient for IPv6. The review's concern about multiple IPs is already mitigated by the interceptor's `.split(',')[0]` logic. This is a false positive on the actual concern but the column length is technically fine.
- **Recommended action:** None needed. Column length 45 handles IPv6. The interceptor already parses correctly.

### Finding 13: User Suspension Not Implemented
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/users/entities/user.entity.ts`: No `suspendedAt`, `suspendedReason`, or `isActive` fields. Zero matches for `suspend` across entire `apps/api/src/`. No suspend endpoint in admin controller. Login doesn't check suspension.
- **Explanation:** Correct. No suspension capability exists.
- **Recommended action:** Add suspension fields, endpoint, and login check.

### Finding 14: No `trust proxy` Configuration
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/api/src/main.ts`: Zero matches for `trust.proxy`, `trust proxy`, or `setTrust`. No `app.set('trust proxy', ...)` call.
- **Explanation:** Correct. Behind a reverse proxy, `req.ip` will be the proxy's IP. The audit interceptor handles `x-forwarded-for` manually, but other parts (like ThrottlerGuard) use `req.ip`.
- **Recommended action:** Set `app.set('trust proxy', 1)` for production deployment.

### Finding 15: Sensitive Data in Error Messages
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:** `apps/api/src/auth/auth.service.ts` line 29: `throw new ConflictException('Email already registered')`. Line 63: `throw new ForbiddenException('Email not verified. Please check your inbox.')`. These enable user enumeration.
- **Explanation:** Correct. Registration and unverified-email login both confirm email existence.
- **Recommended action:** Use generic messages to prevent user enumeration.

### Finding 16: Missing Security Headers Beyond Helmet
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:** `apps/api/src/main.ts` line 21: `app.use(helmet())` — default config, no explicit CSP or Permissions-Policy directives.
- **Explanation:** Correct. Helmet defaults are good but don't include CSP or Permissions-Policy.
- **Recommended action:** Configure explicit CSP directives in helmet config.

---

## Backend Review — Validated Findings

### Finding 1: Missing Role Guard on Admin-Only Challenge Endpoints
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** Same as Security Finding 1. `apps/api/src/challenges/challenges.controller.ts` lines 124-182. All four endpoints use only `JwtAuthGuard`.
- **Explanation:** Exact duplicate of security finding. Confirmed.
- **Recommended action:** Add `RolesGuard` + `@Roles('ADMIN')`.

### Finding 2: Missing Role Guard on Challenge Create
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** Same as Security Finding 2. `apps/api/src/challenges/challenges.controller.ts` lines 72-82. Only `JwtAuthGuard`.
- **Explanation:** Exact duplicate of security finding. Confirmed.
- **Recommended action:** Add `RolesGuard` + `@Roles('EDITOR', 'ADMIN')`.

### Finding 3: Client-Controlled `timeTaken` Enables Score Manipulation
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** Same as Security Finding 7. `submit-attempt.dto.ts` lines 19-22 and `scoring.service.ts` lines 48-51.
- **Explanation:** Confirmed. `timeTaken: 0` gives max time bonus.
- **Recommended action:** Compute time server-side.

### Finding 4: Refresh Token Never Set as HttpOnly Cookie
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** Same as Security Finding 4. Login handler at auth.controller.ts lines 41-60 never sets cookie. Refresh at line 72 reads from cookie that doesn't exist.
- **Explanation:** Confirmed. Exact same issue.
- **Recommended action:** Set refresh token as HttpOnly cookie.

### Finding 5: Scoring Formula Deviates from Spec
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:**
  - `apps/api/src/scoring/scoring.constants.ts`: `BASE_POINTS = 100`, `TIME_BONUS_MAX = 50`, `STREAK_BONUS_PER_DAY = 10`, `STREAK_BONUS_MAX = 50`, `DIFFICULTY_MULTIPLIERS = { EASY: 1.0, MEDIUM: 1.5, HARD: 2.0, EXPERT: 3.0 }`
  - `packages/contracts/src/index.ts` lines 54-56: `SCORE_CORRECT = 100`, `SCORE_FIRST_ATTEMPT_BONUS = 20`, `SCORE_INCORRECT = 0`
  - `packages/contracts/src/index.ts` line 18: `DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD']` — no EXPERT
  - Scoring service line 63: `total = Math.floor((base + timeBonus + streakBonus) * difficultyMultiplier)`
- **Explanation:** Confirmed. The implementation adds time bonus, streak bonus, and difficulty multiplier (including an EXPERT level not in the contracts package). The spec defines only `100 + 20 (first attempt)` with no time bonus for v1. The `EXPERT` difficulty in scoring.constants.ts doesn't even exist in the contracts DIFFICULTIES array.
- **Recommended action:** Align with spec for v1: `score = isCorrect ? (100 + (isFirstAttempt ? 20 : 0)) : 0`.

### Finding 6: Leaderboard N+1 Query
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** `apps/api/src/leaderboard/leaderboard.service.ts` lines 109-122: `for (let i = 0; i < rawEntries.length; i++) { const user = await this.userRepo.findOneBy({ id: raw.userId }); }` — one query per entry.
- **Explanation:** Confirmed. 50 leaderboard entries = 50 additional queries. The `LeaderboardEntry` entity exists (leaderboard-entry.entity.ts) with denormalized `displayName` but is never used by the service.
- **Recommended action:** Use JOIN or query the denormalized leaderboard_entries table.

### Finding 7: Audit Interceptor Never Captures State Changes
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/audit/audit.interceptor.ts` lines 70-71: `before: null, after: null`. Lines 75-76: `.catch(() => {})`. Note: `AdminService.updateUserRole` (admin.service.ts lines 125-134) does manual audit with `before: { role: oldRole }, after: { role: newRole }` — so some audit entries DO capture state, but through manual calls, not the interceptor.
- **Explanation:** The interceptor itself always logs null state. The admin service compensates manually. The review is correct about the interceptor.
- **Recommended action:** Make interceptor capture response data or remove it.

### Finding 8: `createAttempt` Does Not Validate Option Count at DTO Level
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/challenges/dto/create-challenge.dto.ts` line 110: `@MinLength(2)` on options array — minimum 2 options enforced. But no `@MaxLength` and no custom validator for exactly one `isCorrect: true`. `CreateOptionDto` has `@IsBoolean() isCorrect` but no cross-field validation.
- **Explanation:** Correct. The DTO allows creating challenges with 0 correct options or 100 options. Server-side `validateForPublish` may catch this before publish, but early DTO validation would prevent wasted DB writes.
- **Recommended action:** Add custom validator for exactly one correct option and max options count.

### Finding 9: Challenge List Endpoint Exposes All States Publicly
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** Same as Security Finding 6. `challenges.controller.ts` lines 39-56, no guard, `ListChallengesDto` accepts all states.
- **Explanation:** Confirmed. Duplicate of security finding.
- **Recommended action:** Filter public list to PUBLISHED only.

### Finding 10: `sessions.cleanupExpired` Uses Incorrect Delete Criteria
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/sessions/sessions.service.ts` lines 97-102:
  ```typescript
  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepo.delete({
      expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
    });
    return result.affected ?? 0;
  }
  ```
  This passes `new Date()` as a criteria value cast to `IsNull` return type. TypeORM's `delete` with `{ expiresAt: new Date() }` does exact equality match, NOT `< now`. This will only delete sessions that expire at the exact millisecond — effectively deleting nothing.
- **Explanation:** Confirmed. The type cast is nonsensical and the query is broken. Should use `createQueryBuilder` with `WHERE expires_at < :now`.
- **Recommended action:** Use query builder with `LessThan` or raw SQL `expires_at < :now`.

### Finding 11: User Entity Missing Suspension Fields
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/users/entities/user.entity.ts`: No `suspendedAt`, `suspendedReason`, or `isActive` fields. Zero matches for `suspend` across codebase.
- **Explanation:** Confirmed. Same as Security Finding 13.
- **Recommended action:** Add suspension fields and endpoint.

### Finding 12: Missing `@Throttle` Guard Enforcement
- **Status:** FALSE_POSITIVE
- **Severity:** Medium (reassessed)
- **Evidence:** `apps/api/src/rate-limit/rate-limit.module.ts` lines 19-22: `ThrottlerGuard` IS provided as `APP_GUARD`. `RateLimitModule` IS imported in `app.module.ts` line 31. The `@Throttle` decorators ARE enforced.
- **Explanation:** The review incorrectly claims `ThrottlerGuard` is not applied. It IS applied globally via the `APP_GUARD` provider pattern in RateLimitModule. The `@Throttle` decorators work correctly with this setup.
- **Recommended action:** None needed — this is a false positive.

### Finding 13: `AllExceptionsFilter` Re-throws HttpExceptions
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/api/src/filters/all-exceptions.filter.ts` lines 21-23: `if (exception instanceof HttpException) { throw exception; }`. In `main.ts` line 41: `app.useGlobalFilters(new AllExceptionsFilter(), new HttpExceptionFilter())` — AllExceptionsFilter is listed FIRST, then HttpExceptionFilter. Since NestJS processes filters in order and `HttpExceptionFilter` is `@Catch(HttpException)`, when AllExceptionsFilter re-throws, the HttpExceptionFilter catches it.
- **Explanation:** The re-throw pattern works because of the filter registration order, but it's an anti-pattern. The `HttpExceptionFilter` (http-exception.filter.ts) has `@Catch(HttpException)` and handles it properly. So functionally it works, but architecturally fragile.
- **Recommended action:** Use `@Catch()` only for non-HttpException in AllExceptionsFilter, or restructure filter registration.

### Finding 14: `toPublic` Exposes User Email
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/api/src/users/users.service.ts` lines 53-61: `toPublic(user)` returns `{ id, email, role, emailVerified, createdAt }`. The email IS included in the "public" representation.
- **Explanation:** Correct. The method is named `toPublic` but includes email. Used in login response (appropriate) but could leak email if used for public profiles.
- **Recommended action:** Split into `toAuthResponse()` (with email) and `toPublic()` (without email).

### Finding 15: Incomplete Stub Modules
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Low (reassessed from Low)
- **Evidence:**
  - `apps/api/src/badges/badges.service.ts`: FULLY IMPLEMENTED (168 lines) — getAllBadges, getUserBadges, checkAndAwardBadges, seedBadges. NOT a stub.
  - `apps/api/src/profile/profile.service.ts`: FULLY IMPLEMENTED (139 lines) — getProfile, updateProfile, getPublicProfile with stats. ProfileController has full CRUD. NOT a stub.
  - `apps/api/src/notifications/notifications.service.ts`: FULLY IMPLEMENTED (121 lines) — create, list, markRead, markAllRead. NOT a stub.
  - `apps/api/src/reports/reports.service.ts`: FULLY IMPLEMENTED (300 lines) — getOverview, getUserReport, getChallengeReport. But this is ANALYTICS reports, not user-submitted issue reports (see Architecture Finding 8).
  - `apps/api/src/admin/admin.service.ts` line 72: `openReports: 0` — this IS a placeholder.
- **Explanation:** The review claims these are "minimal" stubs, but badges, profile, and notifications are actually fully implemented with real business logic. The "openReports: 0" placeholder is accurate. The reports module implements analytics, not user-submitted issue reports (different from spec).
- **Recommended action:** The "incomplete stub" characterization is overstated for badges, profile, and notifications. The reports module needs a separate entity for user-submitted issue reports per spec §4.7.

### Finding 16: Hardcoded Default JWT Secret
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:** Same as Security Finding 3. auth.module.ts line 18 and jwt.strategy.ts line 25 both have `'dev-access-secret-change-me'` fallback.
- **Explanation:** Confirmed. Duplicate of security finding.
- **Recommended action:** Use `config.getOrThrow` in production.

---

## Architecture Review — Validated Findings

### Finding 1: No Role Guards on Admin-Only Endpoints
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** Same as Security Finding 1 and Backend Finding 1-2. Confirmed across all reviews.
- **Explanation:** Triple-confirmed. The challenge controller's admin endpoints lack RolesGuard.
- **Recommended action:** Add RolesGuard + @Roles to all admin/challenge management endpoints.

### Finding 2: No Repository Abstraction Layer
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** All services inject TypeORM `Repository<T>` directly:
  - `challenges.service.ts` lines 35-38: `@InjectRepository(Challenge)`, `@InjectRepository(ChallengeRevision)`
  - `attempts.service.ts` lines 21-30: Injects 5 repositories (Attempt, Challenge, ChallengeOption, ChallengeRevision, ChallengeCorrectedCode)
  - `leaderboard.service.ts` lines 16-19: `@InjectRepository(Attempt)`, `@InjectRepository(User)`
  - `admin.service.ts` lines 24-31: 4 repositories
  - All other services follow the same pattern
- **Explanation:** Correct. No repository interfaces exist. Services are tightly coupled to TypeORM. This makes unit testing require mocking TypeORM internals.
- **Recommended action:** Introduce repository interfaces for testability and decoupling.

### Finding 3: N+1 Query in Leaderboard Service
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** Same as Backend Finding 6. `leaderboard.service.ts` lines 109-122.
- **Explanation:** Confirmed. Same issue reported in multiple reviews.
- **Recommended action:** Use JOIN or denormalized table.

### Finding 4: Broken `cleanupExpired` Method in SessionsService
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** Same as Backend Finding 10. `sessions.service.ts` lines 97-102. Type cast hack with `new Date() as unknown as ReturnType<typeof IsNull>`.
- **Explanation:** Confirmed. The method effectively does nothing useful.
- **Recommended action:** Fix with query builder and `WHERE expires_at < :now`.

### Finding 5: Challenge State Machine Is Well-Implemented
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:** `apps/api/src/challenges/challenges.service.ts` lines 22-30: `VALID_TRANSITIONS` map is clean and complete. All states have proper transitions defined.
- **Explanation:** This is a positive finding and is accurate. The state machine is well-designed.
- **Recommended action:** None needed.

### Finding 6: Worker Module Has No NestJS Integration
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/worker/src/worker.module.ts`: `WorkerModule` is a plain class (not `@Module()` decorated), creates its own `IORedis` connection, doesn't use DI. `apps/worker/src/main.ts` line 7: `new WorkerModule()` — direct instantiation.
- **Explanation:** Correct. The worker can't share services with the API. It duplicates its own Redis connection. Workers are stubs (publication, badges, email all have placeholder comments like "will be implemented in Phase 3/4").
- **Recommended action:** Convert to NestJS application with shared CoreModule.

### Finding 7: Leaderboard Service Ignores LeaderboardEntry Entity
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/leaderboard/entities/leaderboard-entry.entity.ts` defines `LeaderboardEntry` with `userId`, `period`, `totalScore`, `challengesCompleted`, `rank`. But `leaderboard.service.ts` never imports or uses this entity — it queries `attempts` directly with raw SQL aggregations.
- **Explanation:** Correct. The entity is dead code. The service recomputes rankings on every request.
- **Recommended action:** Implement background job to materialize leaderboard into the entity table.

### Finding 8: Reports Module Misnamed
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/reports/reports.service.ts` implements analytics (PlatformOverview, UserReport, ChallengeReport). No `Report` entity exists for user-submitted issue reports (confirmed: zero `.entity.ts` files in reports directory). The contracts package defines `REPORT_STATES` and `REPORT_TYPES` for user-submitted reports, but no entity implements them.
- **Explanation:** Correct. The module implements admin analytics, not the spec's user-submitted challenge reports (§4.7). The naming collides with the spec requirement.
- **Recommended action:** Create separate `Report` entity for user-submitted reports. Keep analytics module separately.

### Finding 9: Missing Refresh Token Cookie Handling
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** Same as Security Finding 4 and Backend Finding 4. No cookie-parser, no cookie setting in login.
- **Explanation:** Triple-confirmed across reviews.
- **Recommended action:** Add cookie-parser, set HttpOnly cookies.

### Finding 10: Global Prefix Doesn't Match Swagger Path
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:**
  - `apps/api/src/main.ts` line 35: `app.setGlobalPrefix('api/v1')`
  - `apps/api/src/swagger.ts` line 62: `SwaggerModule.setup('api/docs', app, document, ...)`
  - With global prefix `api/v1`, the swagger path becomes `/api/v1/api/docs`
  - But bootstrap log at main.ts line 59 says: `swagger: \`http://localhost:${port}/api/docs\`` — this URL is WRONG
- **Explanation:** Confirmed. The swagger docs will be at `/api/v1/api/docs` (double `api/`), but the log says `/api/docs`. Users following the log will get 404.
- **Recommended action:** Change swagger path to `docs` (becomes `/api/v1/docs`) or exclude from global prefix.

### Finding 11: Scoring Service Includes Time Bonus Despite Spec Saying None
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** Same as Backend Finding 5. `scoring.constants.ts` has `TIME_BONUS_MAX = 50`. Contracts package has `SCORE_CORRECT = 100`, `SCORE_FIRST_ATTEMPT_BONUS = 20`, no time bonus.
- **Explanation:** Confirmed. Spec §4.5 says "No time bonus in version 1."
- **Recommended action:** Remove time bonus from v1 scoring, or document as intentional deviation.

### Finding 12: Contracts Package Has `REJECTED` State Not in Spec
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Low
- **Evidence:** `packages/contracts/src/index.ts` line 26: `CHALLENGE_STATES` includes `'REJECTED'`. The state machine in `challenges.service.ts` line 26 has `REJECTED: []` as a terminal state. The review says spec §5 shows no REJECTED state.
- **Explanation:** REJECTED IS a useful addition (reviewers can reject bad challenges). The review correctly identifies this as a spec deviation. However, calling it a "problem" is overstated — it's a reasonable enhancement. The contracts package also defines `REPORT_STATES` and `REPORT_TYPES` that suggest the spec does contemplate rejection-like states.
- **Recommended action:** Update spec to include REJECTED as a valid state, or document as intentional deviation in ADR.

---

## Cross-Review Deduplication Summary

Several findings appear in multiple reviews:

| Finding | Security | Backend | Architecture | Status |
|---------|----------|---------|--------------|--------|
| Missing role guards on admin endpoints | F1, F2 | F1, F2 | F1 | CONFIRMED |
| JWT secret fallback | F3 | F16 | — | CONFIRMED |
| Refresh token cookie broken | F4 | F4 | F9 | CONFIRMED |
| Rate limiting (false positive) | F5 | F12 | — | FALSE_POSITIVE |
| Challenge list exposes states | F6 | F9 | — | CONFIRMED |
| Client-controlled timeTaken | F7 | F3 | — | CONFIRMED |
| Docker ports exposed | F8 | — | — | CONFIRMED |
| CSRF protection | F9 | — | — | NOT_APPLICABLE (cookie flow broken) |
| Missing password reset | F10 | — | — | CONFIRMED |
| Audit interceptor no state | F11 | F7 | — | CONFIRMED |
| ipAddress column length | F12 | — | — | PARTIALLY_CONFIRMED (already mitigated) |
| No user suspension | F13 | F11 | — | CONFIRMED |
| No trust proxy | F14 | — | — | CONFIRMED |
| User enumeration in errors | F15 | — | — | CONFIRMED |
| Missing CSP headers | F16 | — | — | CONFIRMED |
| Scoring formula deviation | — | F5 | F11 | CONFIRMED |
| Leaderboard N+1 | — | F6 | F3 | CONFIRMED |
| cleanupExpired broken | — | F10 | F4 | CONFIRMED |
| toPublic exposes email | — | F14 | — | CONFIRMED |
| Incomplete stubs | — | F15 | — | PARTIALLY_CONFIRMED (overstated) |
| AllExceptionsFilter re-throw | — | F13 | — | CONFIRMED |
| Option count validation | — | F8 | — | CONFIRMED |
| No repository abstraction | — | — | F2 | CONFIRMED |
| Worker not NestJS | — | — | F6 | CONFIRMED |
| LeaderboardEntry unused | — | — | F7 | CONFIRMED |
| Reports module misnamed | — | — | F8 | CONFIRMED |
| Swagger path conflict | — | — | F10 | CONFIRMED |
| REJECTED state deviation | — | — | F12 | PARTIALLY_CONFIRMED |

---

## Overall Assessment

**Total unique findings:** 28
- **CONFIRMED:** 22
- **PARTIALLY_CONFIRMED:** 3 (ipAddress length, incomplete stubs, REJECTED state)
- **FALSE_POSITIVE:** 2 (Security F5 + Backend F12 — rate limiting IS enforced)
- **NOT_APPLICABLE:** 1 (CSRF — moot while cookie flow is broken)

**Reviews are largely accurate.** The two false positives are both about rate limiting — the `ThrottlerGuard` IS applied globally via `APP_GUARD` in `RateLimitModule`. The incomplete stubs finding is overstated — badges, profile, and notifications are actually fully implemented.

**Top 5 Critical/High Issues to Fix:**
1. Add `RolesGuard` to challenge admin endpoints (Critical × 3 reviews)
2. Fix refresh token cookie flow (High — broken auth)
3. Align scoring formula with spec (High — competitive integrity)
4. Fix leaderboard N+1 query (High — performance)
5. Fix `cleanupExpired` session deletion (High — broken method)
