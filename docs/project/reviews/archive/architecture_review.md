# Architecture Review — Bug Hunt

**Reviewer:** Principal Engineer (Automated)
**Date:** 2026-08-02
**Scope:** NestJS API module structure, layer separation, controllers/services, domain logic, dependency direction, worker, OpenAPI, extensibility
**Spec:** BUG_HUNT_HERMES_PROJECT_SPEC.md

---

## Score: 6/10

The modular monolith structure is well-organized with clear NestJS module boundaries. The challenge lifecycle state machine is properly implemented. Authentication uses refresh token rotation with reuse detection. However, critical authorization gaps on admin endpoints, lack of a proper domain layer, N+1 queries in leaderboard, and a broken session cleanup method significantly impact the architecture.

---

## Findings

### Finding 1: No Role Guards on Admin-Only Endpoints

- **Severity:** Critical
- **Evidence:**
  - `apps/api/src/challenges/challenges.controller.ts` lines 124-182: `@Post(':id/review')`, `@Post(':id/schedule')`, `@Post(':id/publish')`, `@Post(':id/archive')` all use only `@UseGuards(JwtAuthGuard)` — no `RolesGuard`
  - `apps/api/src/challenges/challenges.controller.ts` lines 72-82: `@Post()` (create) uses only `JwtAuthGuard` — should require EDITOR role
- **Reason:** The spec requires EDITOR for creating drafts and ADMIN for review/schedule/publish/archive (§4.6). The `RolesGuard` exists and works but is not applied to these routes. Any authenticated MEMBER can call these endpoints.
- **Recommendation:** Apply `@UseGuards(RolesGuard)` with `@Roles('EDITOR')` on create, and `@Roles('ADMIN')` on review/schedule/publish/archive.

### Finding 2: No Repository Abstraction Layer

- **Severity:** High
- **Evidence:** All services inject TypeORM `Repository<T>` directly via `@InjectRepository()`. Examples:
  - `apps/api/src/challenges/challenges.service.ts` line 36-39: Direct `Repository<Challenge>` and `Repository<ChallengeRevision>`
  - `apps/api/src/attempts/attempts.service.ts` lines 21-30: Injects 5 different repositories directly
  - `apps/api/src/leaderboard/leaderboard.service.ts` lines 16-19: Direct `Repository<Attempt>` and `Repository<User>`
- **Reason:** Without a repository abstraction, services are tightly coupled to TypeORM. The domain logic (state machine, scoring, streak calculation) is interleaved with persistence queries. This makes unit testing require mocking TypeORM internals and prevents swapping persistence layers.
- **Recommendation:** Introduce repository interfaces (e.g., `IChallengeRepository`) and implement them with TypeORM. Services depend on interfaces, not implementations.

### Finding 3: N+1 Query in Leaderboard Service

- **Severity:** High
- **Evidence:** `apps/api/src/leaderboard/leaderboard.service.ts` lines 109-122:
  ```typescript
  for (let i = 0; i < rawEntries.length; i++) {
    const raw = rawEntries[i]!;
    const user = await this.userRepo.findOneBy({ id: raw.userId });
    // ...
  }
  ```
- **Reason:** For each leaderboard entry, a separate `SELECT` query fetches the user. With 50 entries, this is 50+1 queries. This will degrade badly at scale.
- **Recommendation:** Join the user data in the initial query using `.leftJoin('users', 'u', 'u.id = a.user_id')` and select `u.display_name`, `u.avatar_url` in the same query.

### Finding 4: Broken `cleanupExpired` Method in SessionsService

- **Severity:** High
- **Evidence:** `apps/api/src/sessions/sessions.service.ts` lines 97-102:
  ```typescript
  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepo.delete({
      expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
    });
    return result.affected ?? 0;
  }
  ```
- **Reason:** This passes `new Date()` as a `IsNull()` return type, which is a type cast hack that likely doesn't work as intended. It should use a `LessThan` operator to delete sessions where `expiresAt < now`. The method also deletes rather than soft-deletes, which may conflict with the revoke-based soft-delete pattern used elsewhere.
- **Recommendation:** Fix to: `await this.sessionRepo.createQueryBuilder().delete().where('expires_at < :now', { now: new Date() }).andWhere('revoked_at IS NULL').execute()`

### Finding 5: Challenge State Machine Is Well-Implemented

- **Severity:** Info
- **Evidence:** `apps/api/src/challenges/challenges.service.ts` lines 22-30:
  ```typescript
  const VALID_TRANSITIONS: Record<ChallengeState, ChallengeState[]> = {
    DRAFT: ['IN_REVIEW'],
    IN_REVIEW: ['APPROVED', 'DRAFT', 'REJECTED'],
    APPROVED: ['SCHEDULED', 'IN_REVIEW'],
    REJECTED: [], // terminal
    SCHEDULED: ['PUBLISHED', 'APPROVED'],
    PUBLISHED: ['ARCHIVED'],
    ARCHIVED: [], // terminal
  };
  ```
  Validation at lines 273-308 rejects invalid transitions with clear error messages. Pre-publish validation at lines 344-392 checks all required fields.
- **Reason:** This is a positive finding. The state machine is clean, the transition map is explicit, and pre-publish validation is thorough.
- **Recommendation:** None needed.

### Finding 6: Worker Module Has No NestJS Integration

- **Severity:** Medium
- **Evidence:** `apps/worker/src/worker.module.ts` — The worker is a plain class, not a NestJS module. It doesn't use dependency injection, doesn't import `@nestjs/core`, and creates its own IORedis connection. `apps/worker/src/main.ts` instantiates it directly with `new WorkerModule()`.
- **Reason:** The worker can't share services with the API (e.g., database connection, TypeORM entities, config). If the worker needs to update challenge states or award badges, it must duplicate all that logic. The spec says worker responsibilities include "scheduled publication" and "badge-award job" — these need access to the same domain services.
- **Recommendation:** Convert to a proper NestJS application with `NestFactory.create(WorkerModule)`. Share `DatabaseModule`, `ConfigModule`, and relevant service modules via a shared `CoreModule`.

### Finding 7: Leaderboard Service Ignores LeaderboardEntry Entity

- **Severity:** Medium
- **Evidence:** `apps/api/src/leaderboard/entities/leaderboard-entry.entity.ts` defines a `LeaderboardEntry` entity with `period`, `totalScore`, `challengesCompleted`, `rank` fields. But `apps/api/src/leaderboard/leaderboard.service.ts` never uses this entity — it queries `attempts` directly with raw SQL aggregations.
- **Reason:** The entity exists but is dead code. The service recomputes leaderboard rankings on every request by aggregating attempts. For a growing user base, this will become a performance bottleneck. The entity was clearly designed for a materialized/cached leaderboard.
- **Recommendation:** Implement a background job that materializes leaderboard rankings into the `leaderboard_entries` table periodically. The service should read from this table, not recompute from attempts.

### Finding 8: Reports Module Misnamed

- **Severity:** Medium
- **Evidence:** `apps/api/src/reports/reports.service.ts` implements analytics reports (platform overview, user reports, challenge analytics). But the spec (§4.7) defines "Reports" as user-submitted issue reports about challenges (inaccurate answer, unclear explanation, etc.). There's no `Report` entity for user-submitted reports.
- **Reason:** The module name collides with the spec requirement. User-facing challenge reports are not implemented. The admin analytics are useful but belong in an `analytics` or `admin-reporting` module.
- **Recommendation:** Create a separate `Report` entity for user-submitted challenge reports with the states defined in the spec (OPEN, IN_REVIEW, RESOLVED, DISMISSED). Rename or keep the analytics module separately.

### Finding 9: Missing Refresh Token Cookie Handling

- **Severity:** Medium
- **Evidence:** `apps/api/src/auth/auth.controller.ts` line 72: Reads refresh token from `req.cookies['refresh_token']` but:
  - No cookie parser middleware is configured in `main.ts`
  - The login endpoint (lines 44-60) never sets the refresh token as a cookie
  - The `_res` parameter on line 48 is unused (prefixed with `_`)
- **Reason:** The refresh token flow is broken. The controller expects cookies but never sets them. Without `cookie-parser` or `app.use(cookieParser())`, `req.cookies` will be undefined.
- **Recommendation:** Add `cookie-parser` middleware, set the refresh token as an HttpOnly cookie in the login response, and configure `sameSite`/`secure` flags.

### Finding 10: Global Prefix Doesn't Match Swagger Path

- **Severity:** Low
- **Evidence:**
  - `apps/api/src/main.ts` line 35: `app.setGlobalPrefix('api/v1')`
  - `apps/api/src/swagger.ts` line 62: `SwaggerModule.setup('api/docs', ...)` — this becomes `/api/v1/api/docs` due to the global prefix
  - `docker-compose.yml` line 78: health check hits `/api/v1/health` — correct
- **Reason:** Swagger docs will be at `/api/v1/api/docs` instead of the intended `/api/docs`. The double `api/` prefix is confusing.
- **Recommendation:** Either change swagger path to `docs` (so it becomes `/api/v1/docs`) or exclude the swagger path from the global prefix.

### Finding 11: Scoring Service Includes Time Bonus Despite Spec Saying None

- **Severity:** Low
- **Evidence:** `apps/api/src/scoring/scoring.constants.ts` lines 15-16: `TIME_BONUS_MAX = 50`, `DEFAULT_MAX_TIME_SECONDS = 300`. `apps/api/src/scoring/scoring.service.ts` lines 48-51: Calculates time bonus with linear decay.
- **Reason:** Spec §4.5 explicitly states "No time bonus in version 1." The implementation adds complexity beyond V1 scope.
- **Recommendation:** Either update the spec or remove time bonus from V1 scoring.

### Finding 12: Contracts Package Has `REJECTED` State Not in Spec

- **Severity:** Low
- **Evidence:** `packages/contracts/src/index.ts` line 27: `CHALLENGE_STATES` includes `'REJECTED'` but the spec lifecycle (§5) shows `DRAFT → IN_REVIEW → APPROVED → SCHEDULED → PUBLISHED → ARCHIVED` with no REJECTED state.
- **Reason:** The implementation adds a REJECTED terminal state that's not in the spec. This is actually useful (reviewers can reject bad challenges) but should be documented as a spec deviation.
- **Recommendation:** Update the spec to include REJECTED as a valid state, or document this as an intentional deviation in an ADR.

---

## Summary

The architecture has a solid NestJS modular monolith structure with clear module boundaries. The challenge lifecycle state machine and auth flow (refresh token rotation with reuse detection) are well-designed. The main architectural issues are: missing role guards on sensitive endpoints (critical), tight coupling to TypeORM without repository abstraction, N+1 queries, a worker that can't share domain services, and a misnamed reports module. The swagger path conflict and scoring model deviation are lower priority but should be addressed.

## Recommendations (Prioritized)

1. **Add role guards** to challenge admin endpoints — this is a security critical gap
2. **Fix refresh token cookie flow** — add cookie-parser, set cookies on login
3. **Fix N+1 query** in leaderboard service — join user data
4. **Fix `cleanupExpired` method** in sessions service — broken type cast
5. **Convert worker to NestJS** application for service sharing
6. **Create `Report` entity** for user-submitted challenge reports per spec §4.7
7. **Implement materialized leaderboard** using the existing `LeaderboardEntry` entity
8. **Introduce repository interfaces** to decouple services from TypeORM
9. **Fix Swagger path** to avoid double `/api/` prefix
10. **Document scoring model deviation** from V1 spec (time bonus)
