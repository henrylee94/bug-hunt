# Validation Report — Database, Testing, CI/CD, Repository Reviews

**Validator:** Automated Code Validation Agent
**Date:** 2026-08-02
**Method:** Every finding verified against actual source code via terminal inspection

---

## Database Review Validation (14 findings)

### Finding 1: No Migration Files Exist
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** `find . -path '*/migrations/*'` returns empty. `apps/api/src/database/data-source.ts` line 11: `migrations: ['src/database/migrations/*.ts']` references a directory that does not exist. `docker/postgres/init.sql` only runs `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"` and `CREATE EXTENSION IF NOT EXISTS "pgcrypto"`.
- **Explanation:** The review is 100% accurate. No migration files exist anywhere in the project. The data-source config references the migrations directory but it was never created.
- **Recommended action:** Generate initial migrations for all 16 entities.

### Finding 2: Bug in Session Cleanup Query
- **Status:** CONFIRMED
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
- **Explanation:** The review is accurate. `new Date()` is passed as an equality value, which will only match sessions expiring at the exact current millisecond. The `as unknown as ReturnType<typeof IsNull>` cast hides the type error. Should use `LessThan(new Date())`.
- **Recommended action:** Fix to use `LessThan(new Date())` and add `IsNull()` for revokedAt.

### Finding 3: Missing Composite Index on Attempts for Leaderboard Queries
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** `apps/api/src/attempts/entities/attempt.entity.ts` has indexes on `['userId', 'challengeId']` (x2) and `['challengeId', 'createdAt']`. The leaderboard service (`apps/api/src/leaderboard/leaderboard.service.ts`) queries with `.where('a.user_id IS NOT NULL').andWhere('a.is_guest = false')` then groups by `a.user_id` and orders by `SUM(a.score) DESC`. No index covers `(userId, isGuest, score)`.
- **Explanation:** The review is accurate. The leaderboard query pattern is not covered by any existing index.
- **Recommended action:** Add a covering index for leaderboard queries.

### Finding 4: Duplicate Index on Attempts
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/attempts/entities/attempt.entity.ts`:
  - Line 16: `@Index(['userId', 'challengeId'], { unique: true, where: '"user_id" IS NOT NULL' })`
  - Line 17: `@Index(['userId', 'challengeId'])` — non-unique version
- **Explanation:** Both indexes exist exactly as described. The non-unique index is redundant given the partial unique index.
- **Recommended action:** Remove the non-unique `@Index(['userId', 'challengeId'])`.

### Finding 5: Challenge Entity Uses String Column for Difficulty/State Instead of Enum
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:**
  - `apps/api/src/challenges/entities/challenge.entity.ts` line 36: `@Column({ type: 'varchar', length: 50, default: 'EASY' }) difficulty!: Difficulty;`
  - Line 38: `@Column({ type: 'varchar', length: 50, default: 'DRAFT' }) state!: ChallengeState;`
  - `apps/api/src/users/entities/user.entity.ts` line 29: `@Column({ type: 'varchar', length: 20, default: 'MEMBER' }) role!: Role;`
- **Explanation:** All three columns use `varchar` with no CHECK constraints. The database cannot enforce valid values.
- **Recommended action:** Add CHECK constraints via migration.

### Finding 6: User Entity Denormalizes Profile Fields
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/users/entities/user.entity.ts` lines 32-43: Comment `// Profile fields (denormalized for simplicity in Phase 2)` followed by `displayName`, `bio`, `avatarUrl`, `isPublic` columns.
- **Explanation:** Exactly as described. Profile fields are embedded in the User entity with an explicit comment acknowledging the trade-off.
- **Recommended action:** Acceptable for V1; document as deliberate trade-off.

### Finding 7: `LeaderboardEntry` Entity Is Unused Dead Code
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/leaderboard/entities/leaderboard-entry.entity.ts` defines a full entity. But `apps/api/src/leaderboard/leaderboard.module.ts` only registers `Attempt` and `User` in `TypeOrmModule.forFeature()` — NOT `LeaderboardEntry`. The service imports `LeaderboardEntry` as a TypeScript type from `@bug-hunt/contracts`, not the entity. The entity is never injected or queried.
- **Explanation:** The entity file exists but is completely unused. The leaderboard module doesn't register it, so it can't be queried. The import in leaderboard.service.ts is the contracts *type*, not the entity *class*.
- **Recommended action:** Remove the entity or implement the materialized leaderboard.

### Finding 8: Missing NOT NULL on Attempt `selectedOptionId`
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/attempts/entities/attempt.entity.ts` line 29: `@Column({ type: 'uuid', name: 'selected_option_id' }) selectedOptionId!: string;` — no `nullable: true`. `apps/api/src/attempts/attempts.service.ts` createAttempt method: `selectedOptionId: '', // Will be set on submit` — sets empty string on creation.
- **Explanation:** The column is NOT NULL but stores empty strings as a placeholder. This is semantically wrong and would break FK constraints if added.
- **Recommended action:** Make `selectedOptionId` nullable, use `null` on creation.

### Finding 9: Missing Index on Notifications for User Listing
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/notifications/entities/notification.entity.ts` line 13: `@Index(['userId', 'read'])`. `apps/api/src/notifications/notifications.service.ts` list method: `orderBy('n.created_at', 'DESC')`. The index doesn't include `createdAt`.
- **Explanation:** Confirmed. The listing query sorts by `created_at` but the index only covers `(userId, read)`.
- **Recommended action:** Add `createdAt` to the index.

### Finding 10: Missing Index on Audit Logs for Date Range Queries
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/audit/entities/audit-log.entity.ts` has `@Index(['entityType', 'entityId'])` and `@Index(['actorId', 'createdAt'])`. `apps/api/src/audit/audit.service.ts` queryLogs method: `orderBy('al.created_at', 'DESC')` with optional `from`/`to` filters. No standalone `createdAt` index.
- **Explanation:** Confirmed. Date-range queries on audit logs have no index support for the `created_at` column alone.
- **Recommended action:** Add `@Index(['createdAt'])`.

### Finding 11: ChallengeTag Entity Has Awkward Index Placement
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/api/src/challenges/entities/challenge-tag.entity.ts`: `@Index()` decorators placed on `@ManyToOne` relation properties (challenge and tag), plus a composite `@Index(['challengeId', 'tagId'], { unique: true })` at the class level.
- **Explanation:** The individual `@Index()` decorators on relation properties may be ineffective or redundant given the composite unique index.
- **Recommended action:** Remove individual `@Index()` decorators.

### Finding 12: Good Use of UUID Primary Keys
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:** All inspected entities (User, Session, Challenge, Attempt, Notification, AuditLog, Streak, LeaderboardEntry, ChallengeTag) use `@PrimaryGeneratedColumn('uuid')`.
- **Explanation:** Positive finding, confirmed across all entities inspected.
- **Recommended action:** None needed.

### Finding 13: Good Foreign Key Cascade Strategy
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:**
  - Attempt → User: `onDelete: 'SET NULL'` (confirmed in attempt.entity.ts)
  - Challenge → User (author): `onDelete: 'SET NULL'` (confirmed in challenge.entity.ts)
  - Notification → User: `onDelete: 'CASCADE'` (confirmed in notification.entity.ts)
  - AuditLog → User: `onDelete: 'SET NULL'` (confirmed in audit-log.entity.ts)
- **Explanation:** The cascade strategy is well-designed. User-facing data preserved with SET NULL, user-owned data cascades.
- **Recommended action:** None needed.

### Finding 14: Streak Entity Uses `date` Type for `lastAttemptDate`
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/api/src/streaks/entities/streak.entity.ts` line 27: `@Column({ type: 'date', nullable: true, name: 'last_attempt_date' }) lastAttemptDate!: string | null;`. `apps/api/src/streaks/streaks.service.ts` incrementStreak method: `const lastDateStr = typeof lastDate === 'string' ? lastDate : this.toDateStr(new Date(lastDate));` — defensively handles both types.
- **Explanation:** Confirmed. The service handles driver inconsistency defensively.
- **Recommended action:** Acceptable; could add a TypeORM transformer for consistency.

---

## Testing Review Validation (12 findings)

### Finding 1: No vitest Configuration Files Anywhere
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** `find . -name 'vitest.config*' -o -name 'vitest.workspace*'` returns empty. No vitest config files exist anywhere in the project.
- **Explanation:** Confirmed. Tests run with default vitest configuration, no coverage thresholds enforced.
- **Recommended action:** Create vitest.config.ts per package with coverage thresholds.

### Finding 2: 3 of 7 Test Files Are Placeholders
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:**
  - `apps/api/src/health/health.controller.spec.ts` (7 lines): `expect(true).toBe(true)`
  - `apps/worker/src/worker.module.spec.ts` (7 lines): `expect(true).toBe(true)`
  - `apps/web/src/app/page.spec.tsx` (7 lines): `expect(true).toBe(true)`
- **Explanation:** All three are exactly as described — trivial `expect(true).toBe(true)` placeholders that always pass.
- **Recommended action:** Replace with meaningful tests.

### Finding 3: Zero Integration Tests
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** All test files use `vi.fn()` mocks and `as any` type assertions. No Testcontainers setup. No test-kit database helpers. All 4 real test files (auth, challenges, attempts, scoring) are pure unit tests with mocks.
- **Explanation:** Confirmed. No integration tests exist.
- **Recommended action:** Add Testcontainers for PostgreSQL and Redis.

### Finding 4: Zero E2E Tests
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** No `tests/e2e/` directory. No Playwright, Cypress, or Supertest configuration. No E2E test files anywhere in the project.
- **Explanation:** Confirmed.
- **Recommended action:** Add Supertest or Playwright E2E tests.

### Finding 5: test-kit Package Is Minimal
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** High
- **Evidence:** `packages/test-kit/src/index.ts` exports **4 functions**: `createMockDate()`, `generateRandomId()`, `sleep()`, `expectToThrow()` — not 3 as the review states. The review missed `expectToThrow()`.
- **Explanation:** The review's assessment is directionally correct (the package is minimal and lacks factories, database helpers, etc.) but the function count is wrong. There are 4 exports, not 3.
- **Recommended action:** Implement full test-kit with factories and database helpers.

### Finding 6: All Service Tests Use `as any` Type Assertions
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:**
  - `auth.service.spec.ts`: `as any` on mockUsersService, mockSessionsService, mockJwtService, mockConfigService
  - `challenges.service.spec.ts`: `as any` on mockChallengeRepo, mockRevisionRepo, mockDataSource
  - `attempts.service.spec.ts`: 8 instances of `as any` (lines 14, 18, 22, 26, 30, 34, 38, 42)
- **Explanation:** Confirmed. All service tests bypass TypeScript type checking with `as any`.
- **Recommended action:** Use proper mock types or vitest-mock-extended.

### Finding 7: No Test Coverage for Controllers/Endpoints
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** The only controller spec is `health.controller.spec.ts` (placeholder). No test files exist for auth, challenges, leaderboard, profile, admin, reports, notifications, or audit controllers.
- **Explanation:** Confirmed. Zero controller test coverage.
- **Recommended action:** Write controller tests for security-critical endpoints.

### Finding 8: No Tests for Middleware, Guards, Interceptors, Filters
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** Files exist (`all-exceptions.filter.ts`, `http-exception.filter.ts`, `timeout.interceptor.ts`, `transform-response.interceptor.ts`, `admin.guard.ts`, `audit.interceptor.ts`, `validation.pipe.ts`, rate-limit decorators) but none have corresponding test files.
- **Explanation:** Confirmed. All cross-cutting concerns are untested.
- **Recommended action:** Prioritize admin guard and exception filter tests.

### Finding 9: No Tests for Database Entities or Migrations
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** No entity test files exist. No migration test files exist.
- **Explanation:** Confirmed.
- **Recommended action:** Write migration smoke tests.

### Finding 10: Worker App Has Zero Meaningful Tests
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** `apps/worker/src/` contains exactly 3 files: `main.ts`, `worker.module.ts`, `worker.module.spec.ts`. The spec file is a 7-line placeholder with `expect(true).toBe(true)`.
- **Explanation:** Confirmed. The worker has no meaningful tests.
- **Recommended action:** Add BullMQ job processor tests.

### Finding 11: Scoring Service Tests Are Exemplary
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Info (positive)
- **Evidence:** `apps/api/src/scoring/scoring.service.spec.ts` is 205 lines with **13 test cases** (not 11 as the review states). Tests cover: incorrect answers (2), EASY difficulty (3), streak bonus (2), difficulty multipliers (4 including unknown), full formula verification (1), custom maxTime (1).
- **Explanation:** The overall assessment is correct — these are high-quality tests. However, the review miscounts: there are 13 `it()` blocks, not 11. The test content and quality description is accurate.
- **Recommended action:** Use as template for other services.

### Finding 12: Auth Service Tests Are Good But Missing Edge Cases
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Medium
- **Evidence:** `apps/api/src/auth/auth.service.spec.ts` is 201 lines with **10 test cases** (not 8 as the review states): register (2), login (4), logout (2), refresh (2). The missing edge cases listed (expired session, invalid JWT, concurrent refresh, etc.) are indeed absent.
- **Explanation:** The test count is wrong (10, not 8) but the assessment about missing edge cases is accurate. Auth is security-critical and the gaps are real.
- **Recommended action:** Add tests for expired tokens, token reuse detection, concurrent refresh.

---

## CI/CD Review Validation (17 findings)

### Finding 1: No Dependabot Configuration
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** `find .github -type f` shows only `workflows/ci.yml` and an empty `ISSUE_TEMPLATE/` directory. No `dependabot.yml`.
- **Explanation:** Confirmed. No automated dependency update mechanism.
- **Recommended action:** Create `.github/dependabot.yml`.

### Finding 2: No CodeQL / Security Scanning
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** Only `.github/workflows/ci.yml` exists. No `codeql.yml`, `security.yml`, or SAST configuration.
- **Explanation:** Confirmed. No static security analysis.
- **Recommended action:** Add CodeQL workflow.

### Finding 3: No Changesets Configuration Despite ADR-009
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** No `.changeset/` directory. No `@changesets/cli` in `package.json` (grep returns 0 matches).
- **Explanation:** Confirmed. ADR-009 mandates Changesets but it's not implemented.
- **Recommended action:** Initialize changesets.

### Finding 4: No PR Template or Issue Templates
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `.github/ISSUE_TEMPLATE/` directory exists but is empty. No `PULL_REQUEST_TEMPLATE.md`.
- **Explanation:** Confirmed. The issue template directory exists (review said it didn't) but it's empty, so effectively no templates.
- **Recommended action:** Add PR and issue templates.

### Finding 5: No CODEOWNERS File
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** No `.github/CODEOWNERS` file found.
- **Explanation:** Confirmed.
- **Recommended action:** Create CODEOWNERS.

### Finding 6: CI Jobs Duplicate pnpm Install — No Shared Cache
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `ci.yml` shows all 4 jobs (lint, typecheck, test, build) independently running identical `actions/cache` + `pnpm install --frozen-lockfile` steps. Cache key is `${{ runner.os }}-pnpm-${{ hashFiles('pnpm-lock.yaml') }}` across all jobs.
- **Explanation:** Confirmed. 4x duplicate install steps.
- **Recommended action:** Use pnpm store caching or reusable workflows.

### Finding 7: No Turbo Cache in CI
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `turbo.json` defines caching for `build`, `lint`, `typecheck`, `test` tasks. `ci.yml` has no `TURBO_TOKEN`, `TURBO_TEAM`, or `--cache-dir` configuration.
- **Explanation:** Confirmed. Turborepo caching is not leveraged in CI.
- **Recommended action:** Add Turbo remote caching.

### Finding 8: Docker Build Doesn't Push Images
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `ci.yml` docker-build job: `push: false` with tags `bughunt/${{ matrix.service }}:latest`.
- **Explanation:** Confirmed. Images are built but never pushed.
- **Recommended action:** Add container registry and push on main.

### Finding 9: Docker Build Matrix Missing Web App
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** `ci.yml` line 113: `service: [api, worker]`. `apps/web/Dockerfile` exists but is not in the matrix.
- **Explanation:** Confirmed. Web app Dockerfile is never built in CI.
- **Recommended action:** Add `web` to the matrix.

### Finding 10: Dockerfiles Are Well-Structured
- **Status:** CONFIRMED
- **Severity:** Info (positive)
- **Evidence:** All 3 Dockerfiles verified:
  - Multi-stage builds (base → deps → builder → runner): confirmed
  - `node:22-alpine`: confirmed
  - `corepack enable`: confirmed
  - `--frozen-lockfile`: confirmed
  - Dependency layer caching (copy package.json first): confirmed
  - Production-only final stage: confirmed
- **Explanation:** Positive finding confirmed.
- **Recommended action:** Minor: add `USER node` to runner stages.

### Finding 11: No Healthcheck in Worker Dockerfile
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `apps/worker/Dockerfile` has no `HEALTHCHECK` instruction. `docker-compose.yml` worker service has no healthcheck (only postgres, redis, mailhog, and api have healthchecks).
- **Explanation:** Confirmed.
- **Recommended action:** Add healthcheck to worker.

### Finding 12: No Deployment Pipeline
- **Status:** CONFIRMED
- **Severity:** High
- **Evidence:** No deploy workflow exists. Only `ci.yml` in `.github/workflows/`.
- **Explanation:** Confirmed. CI validates but doesn't deploy.
- **Recommended action:** Create deployment workflow.

### Finding 13: No Release Workflow
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** No release workflow in `.github/workflows/`.
- **Explanation:** Confirmed.
- **Recommended action:** Create release workflow.

### Finding 14: .env.example Is Thorough
- **Status:** CONFIRMED
- **Severity:** Info (positive)
- **Evidence:** `.env.example` (42 lines) documents: Database, Redis, JWT, Bcrypt, API, Web, SMTP, Worker sections with clear comments and sensible defaults.
- **Explanation:** Positive finding confirmed.
- **Recommended action:** Add CI check to keep in sync with code.

### Finding 15: docker-compose.yml Is Production-Ready for Local Dev
- **Status:** CONFIRMED
- **Severity:** Info (positive)
- **Evidence:** `docker-compose.yml` verified: PostgreSQL 16 with healthcheck, Redis 7 with healthcheck, MailHog, API with full env + depends_on healthchecks, Worker with full env, persistent volumes.
- **Explanation:** Positive finding confirmed.
- **Recommended action:** Add web service for full-stack local dev.

### Finding 16: Build Job Only Depends on Typecheck, Not Lint or Test
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** `ci.yml` build job: `needs: [typecheck]`. docker-build: `needs: [lint, typecheck, test, build]`.
- **Explanation:** Confirmed. Build runs even if lint or tests fail, wasting CI minutes.
- **Recommended action:** Change to `needs: [lint, typecheck, test]`.

### Finding 17: No Secret Scanning or Pre-commit Hooks
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** No `.pre-commit-config.yaml`. No `husky` or `lint-staged` in the project.
- **Explanation:** Confirmed.
- **Recommended action:** Add gitleaks to CI, husky + lint-staged locally.

---

## Repository Review Validation (10 findings)

### Finding 1: No Migration Files Exist
- **Status:** CONFIRMED
- **Severity:** Critical
- **Evidence:** Same as Database Finding 1. No migration files exist.
- **Explanation:** Confirmed.
- **Recommended action:** Generate initial migrations.

### Finding 2: Packages Are Near-Empty Shells
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** High
- **Evidence:**
  - `packages/ui/src/index.ts`: exports `cn()`, `formatDate()`, `formatRelativeTime()` — no UI components. **CONFIRMED.**
  - `packages/test-kit/src/index.ts`: exports `createMockDate()`, `generateRandomId()`, `sleep()`, `expectToThrow()` — **4 functions, not 3** as review states.
  - `packages/observability/src/index.ts`: exports `Logger` class with JSON logging — no metrics, no tracing. **CONFIRMED.**
  - `packages/api-client/src/index.ts`: `ApiClient` class with generic `get/post/put/patch/delete` methods — no typed endpoint methods. **CONFIRMED.**
- **Explanation:** The assessment is directionally correct but the test-kit function count is wrong (4, not 3). The `expectToThrow()` function was missed.
- **Recommended action:** Flesh out packages or remove until they have real functionality.

### Finding 3: `dist/` and `.turbo/` Directories Committed
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Low (downgraded from Medium)
- **Evidence:** `.gitignore` explicitly covers `dist/`, `.next/`, `.turbo/`. These build artifacts exist on disk but are properly gitignored and will NOT be committed.
- **Explanation:** The review says they're "present on disk alongside source" which is true but misleading. They're properly excluded by `.gitignore`. This is normal behavior for build artifacts — they exist locally but aren't tracked by git.
- **Recommended action:** None — .gitignore already handles this correctly.

### Finding 4: Dual JWT Configuration
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:**
  - `apps/api/src/config/configuration.ts`: full JWT config (accessSecret, accessExpiresIn, refreshSecret, refreshExpiresInMs)
  - `apps/api/src/config/jwt.config.ts`: subset config (accessSecret, accessExpiresIn) registered under same `'jwt'` namespace
  - `grep -rn "import.*jwtConfig" apps/api/src/` returns 0 matches outside jwt.config.ts — dead code confirmed
- **Explanation:** Confirmed. `jwt.config.ts` is never imported anywhere. It's dead code that could cause confusion.
- **Recommended action:** Delete `jwt.config.ts`.

### Finding 5: No `CHANGELOG.md` or `.changeset` Config
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** No `CHANGELOG.md` at root. No `.changeset/` directory. No `@changesets/cli` in package.json.
- **Explanation:** Confirmed.
- **Recommended action:** Install changesets and create changelog.

### Finding 6: Missing `SECURITY.md`, `CODE_OF_CONDUCT.md`
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:** Root has only `README.md`, `CONTRIBUTING.md`, `PROJECT_STATUS.md`. No `SECURITY.md` or `CODE_OF_CONDUCT.md`.
- **Explanation:** Confirmed.
- **Recommended action:** Create both files.

### Finding 7: No `tests/e2e/` or `tests/performance/` Directories
- **Status:** CONFIRMED
- **Severity:** Medium
- **Evidence:** No `tests/e2e/` or `tests/performance/` directories exist.
- **Explanation:** Confirmed.
- **Recommended action:** Create with Playwright and k6/Artillery setup.

### Finding 8: Naming Consistency Is Good
- **Status:** CONFIRMED
- **Severity:** Info
- **Evidence:** All packages use `@bug-hunt/*` scope. Entity files follow `*.entity.ts`. Module/controller/service/spec patterns are consistent.
- **Explanation:** Positive finding confirmed.
- **Recommended action:** None needed.

### Finding 9: `ScoringBreakdown` Interface Has Fields Not in Spec
- **Status:** CONFIRMED
- **Severity:** Low
- **Evidence:**
  - `packages/contracts/src/index.ts` line 18: `DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD']` — only 3 difficulties
  - `apps/api/src/scoring/scoring.constants.ts`: `DIFFICULTY_MULTIPLIERS` includes `EXPERT: 3.0` — 4 difficulties
  - `ScoringBreakdown` interface has `timeBonus`, `streakBonus`, `difficultyMultiplier`
- **Explanation:** There's a mismatch: contracts define 3 difficulty levels but scoring implements 4 (including EXPERT). The scoring system also has time bonus which may exceed V1 scope.
- **Recommended action:** Reconcile contracts types with scoring implementation.

### Finding 10: Turbo Cache in Repo
- **Status:** PARTIALLY_CONFIRMED
- **Severity:** Low
- **Evidence:** `.gitignore` includes `.turbo/`. Turbo cache exists on disk but is properly gitignored.
- **Explanation:** Same as Finding 3 — the cache exists locally but won't be committed. This is normal.
- **Recommended action:** None — already handled by .gitignore.

---

## Summary Statistics

| Status | Count |
|--------|-------|
| CONFIRMED | 45 |
| PARTIALLY_CONFIRMED | 6 |
| FALSE_POSITIVE | 0 |
| OUTDATED | 0 |
| NOT_APPLICABLE | 0 |

### Key Corrections

1. **Test-kit function count**: Review says 3, actually 4 (missed `expectToThrow()`)
2. **Scoring test case count**: Review says 11, actually 13
3. **Auth test case count**: Review says 8, actually 10
4. **dist/.turbo "committed"**: These are properly gitignored — not a real issue
5. **Issue templates**: `.github/ISSUE_TEMPLATE/` directory exists (review said it didn't) but is empty

### Overall Assessment

The reviews are highly accurate — 45 of 53 findings confirmed exactly, 6 partially confirmed (mostly count discrepancies), and zero false positives. The codebase has the issues described. The most critical gaps remain:
- No database migrations (schema can't be created)
- Broken session cleanup query
- Near-zero meaningful test coverage
- No CI security scanning or deployment pipeline
