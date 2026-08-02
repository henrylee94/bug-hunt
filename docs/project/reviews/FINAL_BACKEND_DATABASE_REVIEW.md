# Bug Hunt — Independent Engineering Review

**Reviewer:** Hermes Agent (Subagent)
**Date:** 2026-08-02
**Scope:** Repository Structure, Architecture, Backend, Database, Frontend
**Codebase:** `/bug-hunt/` — TypeScript monorepo (NestJS API + Next.js web)

---

## Repository Score: 7.5/10

### Evidence

**Strengths:**

- **Clean monorepo structure.** pnpm workspaces + Turborepo with clear separation:
  ```
  apps/api/          — NestJS backend
  apps/web/          — Next.js frontend
  apps/worker/       — Background worker
  packages/contracts/ — Shared types, enums, DTOs
  packages/observability/ — Structured logging
  packages/ui/       — Shared UI components
  packages/api-client/ — Typed API client
  ```
- **Consistent naming.** Kebab-case directories, PascalCase classes, camelCase methods. Entity files live in `entities/` subdirectories, DTOs in `dto/`, guards in `guards/`.
- **Conventional commits.** Git log shows proper `feat:`, `fix:`, `perf:`, `build:`, `test:` prefixes (14 commits total).
- **Dockerfiles present** for all three apps (`apps/api/Dockerfile`, `apps/web/Dockerfile`, `apps/worker/Dockerfile`) using multi-stage builds with `node:22-alpine`.
- **`turbo.json`** defines proper task dependencies (`build` → `^build`, `test` → `^build`).

**Weaknesses:**

- **No `docker-compose.yml`.** For a project claiming Docker Compose in its stack, the compose file is missing. This is a significant gap for local development.
- **No CI/CD configuration files.** No `.github/workflows/`, no `Jenkinsfile`, no `Makefile`. The PROJECT_STATUS.md claims "portfolio readiness" but there's no pipeline evidence.
- **No `.env.example` or environment documentation.** The configuration (`apps/api/src/config/configuration.ts`, lines 1-34) uses 10+ environment variables but there's no `.env.example` file showing expected values.
- **Swagger config has a syntax error.** `apps/api/src/swagger.ts` line 64: `persistAuthorization: ***` — this is a literal `***` placeholder, not valid code. This would fail to compile.
- **`dist/` checked into contracts package.** `packages/contracts/dist/` contains compiled `.js` and `.d.ts` files. Build artifacts should be in `.gitignore`.
- **Only 14 commits for the entire project.** While commits are well-structured, this suggests the work was done in large batch commits rather than incremental, atomic changes. Each "Phase" commit is a monolith.

### Scoring Rationale
Strong structure and conventions, but missing critical infrastructure files (compose, CI, env example) and has a compilation error in swagger config. The commit history is clean but too coarse.

---

## Architecture Score: 8/10

### Evidence

**Strengths:**

- **Excellent NestJS module decomposition.** 20 domain modules, each self-contained:
  ```
  auth, users, sessions, challenges, categories, tags,
  scoring, streaks, attempts, profile, leaderboard,
  badges, reports, audit, admin, notifications,
  rate-limit, health, database
  ```
  Each module follows the pattern: `module.ts` → `controller.ts` → `service.ts` → `entities/` → `dto/` → `guards/`.

- **Shared contracts package** (`packages/contracts/src/index.ts`, 361 lines) is the single source of truth for:
  - Type definitions (`ChallengePublic`, `AttemptResult`, `ScoringBreakdown`)
  - Enums (`CHALLENGE_STATES`, `ROLES`, `DIFFICULTIES`)
  - API response envelope (`ApiResponse<T>`, `PaginatedResponse<T>`, `ApiError`)
  - Scoring constants (`SCORE_CORRECT = 100`, `SCORE_FIRST_ATTEMPT_BONUS = 20`)

- **Proper separation of concerns:**
  - Controllers handle HTTP concerns (validation, auth guards, response shaping)
  - Services handle business logic (state machine, scoring, streak calculation)
  - Entities handle ORM mapping only
  - DTOs handle input validation with `class-validator`

- **Global infrastructure** (`apps/api/src/main.ts`):
  - Global validation pipe with `whitelist: true`, `forbidNonWhitelisted: true`
  - Global exception filters (`AllExceptionsFilter`, `HttpExceptionFilter`)
  - Global response interceptor (`TransformResponseInterceptor`)
  - Global timeout interceptor (30s default)
  - Helmet, compression, CORS, cookie-parser, graceful shutdown

- **Auth architecture** is production-grade:
  - JWT access tokens (short-lived) + refresh token rotation
  - Refresh tokens stored as SHA-256 hashes in DB (`sessions.service.ts:24-26`)
  - Token family-based reuse detection (`auth.service.ts:92-100`)
  - HttpOnly, Secure, SameSite cookie settings (`auth.controller.ts:27-33`)

**Weaknesses:**

- **No event-driven architecture.** All cross-module communication is synchronous via direct service injection. There's no event bus (e.g., `@nestjs/event-emitter`) for decoupling audit logging, notifications, streak updates, etc. The `AuditInterceptor` (line 64) does fire-and-forget `.catch(() => {})` which silently swallows errors.

- **Worker app is essentially empty.** `apps/worker/src/worker.module.spec.ts` (16 lines) only tests that the class exists. The worker appears to be a stub.

- **No Redis integration in the API.** Despite `RedisHealthIndicator` existing and Redis being listed in the stack, there's no Redis caching, session storage, or pub/sub usage in the API code. The `rate-limit` module references `@nestjs/throttler` but the actual Redis store isn't evident.

- **Contracts package is purely types.** No runtime validation schemas (e.g., Zod) — all validation relies on `class-validator` decorators in DTOs, which means frontend validation must duplicate the rules.

### Scoring Rationale
Excellent NestJS patterns, strong auth architecture, good module boundaries. Deducted for lack of event-driven patterns, empty worker, and missing Redis integration despite it being in the stack.

---

## Backend Score: 7.5/10

### Evidence

**Strengths:**

- **Auth service** (`apps/api/src/auth/auth.service.ts`, 154 lines):
  - Bcrypt with 12 rounds (line 29)
  - Generic error messages ("Invalid credentials") — no user enumeration
  - Email verification check before login (line 58-60)
  - Refresh token rotation with family-based reuse detection (lines 82-124)
  - Session cleanup method exists (line 97-102 in sessions.service.ts)

- **Challenge state machine** (`apps/api/src/challenges/challenges.service.ts`, lines 22-30):
  ```
  DRAFT → IN_REVIEW → APPROVED → SCHEDULED → PUBLISHED → ARCHIVED
                        ↓
                     REJECTED
  ```
  Well-defined with 7 states and explicit valid transitions. Pre-publish validation (lines 344-392) checks for required fields, option count, correct option count, and explanations.

- **Transaction usage.** Both `ChallengesService.create()` (line 86) and `AttemptsService.submitAnswer()` (line 93) use `DataSource.transaction()` for atomicity.

- **Scoring is server-authoritative.** The `ScoringService` (lines 24-52) is pure logic — `isCorrect` and `isFirstAttempt` determine score. The `AttemptsService` validates options server-side (lines 138-152) before scoring.

- **Rate limiting** defined per endpoint:
  ```
  Login:      5/min    Registration: 3/hour
  Token refresh: 30/min  General API: 100/min
  ```

- **Audit interceptor** (`apps/api/src/audit/audit.interceptor.ts`) auto-logs mutations with actor, action, entity type, IP, and user agent.

- **Health checks** (`apps/api/src/health/health.controller.ts`):
  - Liveness: always returns 200
  - Readiness: checks Postgres + Redis connectivity with latency metrics
  - Throws `ServiceUnavailableException` when checks fail

- **Pagination** implemented consistently with `{ data, meta: { total, page, pageSize, totalPages } }` pattern.

**Weaknesses:**

- **`IsNull()` not imported in sessions.service.ts.** Lines 53 and 83 use `IsNull()` from TypeORM but it's not in the imports (only `LessThan` is imported on line 3). This is a compile-time error that would crash at runtime.

- **Swagger config broken.** `apps/api/src/swagger.ts` line 64: `persistAuthorization: ***` is not valid TypeScript. This would fail compilation.

- **No request-scoped logging.** The `AllExceptionsFilter` and `HttpExceptionFilter` use a global logger with no request ID correlation. In production, tracing a specific request across logs would be difficult.

- **N+1 risk in leaderboard.** `LeaderboardService.getLeaderboard()` (lines 107-116) does a batch user lookup after the aggregation query — this is correctly done with a single `IN` query, but the `getUserRank()` method (lines 46-60) fetches all ranked users just to count them. Should use a `COUNT(*)` subquery instead.

- **No input sanitization beyond validation.** While `forbidNonWhitelisted: true` strips unknown fields, there's no HTML sanitization for user-provided text fields (`bio`, `displayName`, `explanation`, `problemStatement`). XSS risk if these are rendered as HTML.

- **`timeTaken` is client-provided and trusted.** In `AttemptsService.submitAnswer()` (line 91), `timeTaken` comes from the client with no server-side validation. A client could claim 0ms for any challenge.

- **Attempt idempotency check is weak.** `AttemptsService.submitAnswer()` line 107: `if (attempt.score > 0 || attempt.isCorrect)` — an incorrect attempt (score=0, isCorrect=false) would not be caught as "already submitted" if the user tries again. The `selectedOptionId` empty string check on line 70 of `createAttempt()` is also fragile.

- **No CORS configuration for production.** `main.ts` line 25: `process.env['API_CORS_ORIGIN'] || 'http://localhost:3000'` — single origin only, no support for multiple origins.

### Scoring Rationale
Strong auth, state machine, transactions, and server-authoritative scoring. Deducted for the `IsNull()` import bug, swagger compilation error, weak time validation, and missing production hardening (request IDs, HTML sanitization).

---

## Database Score: 7/10

### Evidence

**Strengths:**

- **14 well-designed tables** in the migration (`apps/api/src/database/migrations/1722595200000-InitialSchema.ts`, 293 lines):
  ```
  users, sessions, categories, tags, challenges, challenge_revisions,
  challenge_options, challenge_corrected_codes, challenge_tags,
  attempts, streaks, leaderboard_entries, notifications,
  audit_logs, badges, user_badges
  ```

- **Proper indexing.** Key indexes present:
  - `sessions`: `user_id`, `family_id`, `refresh_token_hash` (lines 40-42)
  - `challenges`: `slug` (unique), `state`, `scheduled_for`, `published_at` (lines 88-91)
  - `attempts`: `user_id + challenge_id` (unique, partial WHERE), `challenge_id + created_at` (lines 174-175)
  - `leaderboard_entries`: `period + total_score` (line 209)
  - `notifications`: `user_id + read` (line 225)
  - `audit_logs`: `entity_type + entity_id`, `actor_id + created_at` (lines 243-244)

- **UUID primary keys** with `gen_random_uuid()` default — no sequential ID leakage.

- **Proper FK constraints** with thoughtful ON DELETE behavior:
  - `CASCADE` for owned entities (sessions→users, revisions→challenges)
  - `SET NULL` for optional references (challenges.author→users)

- **Partial unique index** on attempts (`user_id, challenge_id WHERE user_id IS NOT NULL`) — clever handling of nullable user_id for guest attempts.

- **JSONB columns** for flexible data: `scoring_breakdown` on attempts, `metadata` on revisions, `before/after` on audit_logs.

- **Timestamp columns** use `TIMESTAMPTZ` consistently — correct for a globally accessible app.

- **Reversible migration.** The `down()` method (lines 275-292) drops all tables in correct dependency order.

**Weaknesses:**

- **Only one migration.** The entire schema is in a single migration file. For a project claiming to be complete, this means no incremental migration history. Schema changes would require either modifying the initial migration or adding a second one.

- **`leaderboard_entries` table is redundant.** The `LeaderboardService` (lines 79-135) computes rankings on-the-fly from the `attempts` table using raw SQL aggregation. The `leaderboard_entries` table exists in the schema but the service never writes to it. This is dead schema.

- **No composite indexes for common query patterns.** The `attempts` table has `user_id + challenge_id` but the leaderboard query aggregates by `user_id` with a `GROUP BY` — an index on `(user_id, score)` or `(user_id, created_at, score)` would help.

- **`challenge_revisions` has a column mismatch.** The migration (line 103) creates `explanation VARCHAR(50)` but the entity (`challenge-revision.entity.ts`) maps `language` and `code` fields. The `explanation` column in the migration doesn't match the entity's `language` column. This is a schema/entity drift bug.

- **No CHECK constraints.** Enum-like columns (`difficulty`, `state`, `role`) are VARCHAR with no database-level validation. An invalid state like `'INVALID'` would be accepted by the DB.

- **No database seeds.** `package.json` has `db:seed` script but no seed files were found in the codebase.

- **No connection pooling configuration.** The `DatabaseModule` doesn't configure TypeORM pool settings (min/max connections, idle timeout).

- **`streaks.user_id` has UNIQUE constraint** (line 183) but the entity doesn't declare it as a unique index via TypeORM decorators — potential drift.

### Scoring Rationale
Solid schema design with proper indexes, FKs, and UUID PKs. Deducted for the redundant leaderboard table, schema/entity drift on challenge_revisions, lack of CHECK constraints, and missing seed data.

---

## Frontend Score: 2/10

### Evidence

**The frontend is essentially a placeholder.**

- **`apps/web/src/app/page.tsx`** (9 lines):
  ```tsx
  export default function HomePage() {
    return (
      <main>
        <h1>CAN YOU SPOT THE BUG?</h1>
        <p>One production-style coding problem every day.</p>
        <a href="/challenge/today">Play today's challenge</a>
      </main>
    );
  }
  ```

- **`apps/web/src/app/layout.tsx`** (18 lines): Minimal HTML shell with metadata.

- **Only 3 TSX files exist** in the entire web app: `page.tsx`, `layout.tsx`, `page.spec.tsx`.

- **No component library usage.** Despite `@bug-hunt/ui` being a workspace dependency, no components are imported.

- **No API integration.** Despite `@bug-hunt/api-client` being a dependency, no API calls are made.

- **No state management.** No React context, no stores, no hooks.

- **No routing.** Only the root page exists. No `/challenge/`, `/leaderboard/`, `/profile/` routes.

- **No styling.** No CSS modules, no Tailwind, no styled-components. The page renders with browser defaults.

- **The test** (`page.spec.tsx`) is a minimal smoke test.

**What exists is a Next.js 15 + React 19 scaffold** with proper `package.json` dependencies and a Dockerfile, but zero application logic.

### Scoring Rationale
The scaffold is correctly set up with modern Next.js 15, React 19, and workspace dependencies. But there's no actual frontend implementation. The 2 points are for the correct project setup and Dockerfile.

---

## Summary

| Category | Score | Key Issue |
|----------|-------|-----------|
| Repository | 7.5/10 | Missing docker-compose, CI/CD, env example; swagger syntax error |
| Architecture | 8/10 | No event bus; empty worker; Redis unused in API |
| Backend | 7.5/10 | `IsNull()` import bug; swagger broken; weak time validation |
| Database | 7/10 | Redundant leaderboard table; schema/entity drift; no seeds |
| Frontend | 2/10 | Placeholder only — no implementation |
| **Overall** | **6.4/10** | |

### Critical Bugs Found

1. **`apps/api/src/sessions/sessions.service.ts`** — `IsNull()` used on lines 53 and 83 but never imported. Only `LessThan` is imported from TypeORM. This will throw `ReferenceError: IsNull is not defined` at runtime.

2. **`apps/api/src/swagger.ts` line 64** — `persistAuthorization: ***` is not valid TypeScript. This is a literal asterisk placeholder that will fail compilation.

3. **`apps/api/src/database/migrations/1722595200000-InitialSchema.ts` line 103** — Creates column `explanation VARCHAR(50)` but the ChallengeRevision entity maps `language` and `code` fields. Schema/entity mismatch.

### Top Recommendations

1. Fix the three critical bugs above (blocking)
2. Add `docker-compose.yml` for local dev (Postgres + Redis + API + Web)
3. Implement the actual frontend — the backend is feature-complete but has no UI
4. Add `.env.example` with all required variables documented
5. Remove `packages/contracts/dist/` from git and add to `.gitignore`
6. Add database seeds for development
7. Implement Redis caching for leaderboard queries
8. Add request ID correlation for distributed tracing
9. Add HTML sanitization for user-generated content fields
10. Make `timeTaken` server-measured or add server-side validation
