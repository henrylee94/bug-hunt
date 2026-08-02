# Final Review — Bug Hunt

**Chief Reviewer:** Principal Engineer (Automated)
**Date:** 2026-08-02
**Reviews Synthesized:** 9 domain reviews (Repository, Architecture, Database, Backend, Security, Frontend, Testing, CI/CD, Documentation)

---

## Scores Summary

| Review | Score | Weight | Weighted |
|--------|-------|--------|----------|
| Repository | 7/10 | 1.0× | 7.0 |
| Architecture | 6/10 | 1.5× | 9.0 |
| Backend | 5/10 | 1.5× | 7.5 |
| Frontend | 1/10 | 0.5× | 0.5 |
| Database | 6/10 | 1.0× | 6.0 |
| Security | 5/10 | 1.5× | 7.5 |
| Testing | 3/10 | 1.0× | 3.0 |
| CI/CD | 4/10 | 0.5× | 2.0 |
| Documentation | 7.5/10 | 0.5× | 3.75 |
| Portfolio | 7/10 | 1.0× | 7.0 |
| **Overall** | **5.5/10** | **10.0** | **53.75** |

> **Scoring methodology:** Weights prioritize Backend, Architecture, and Security (1.5× each) as the critical engineering pillars. Repository, Database, Testing, and Portfolio get standard weight (1.0×). Frontend, CI/CD, and Documentation get lower weight (0.5×) — important but less critical for a backend-focused project. Overall = 53.75 / 10.0 = 5.4/10.

---

## Top 20 Strengths

1. **Challenge state machine is well-designed.** `apps/api/src/challenges/challenges.service.ts` lines 22-30 — explicit `VALID_TRANSITIONS` map with 7 states, pre-publish validation at lines 344-392 checks all required fields before allowing publication.

2. **Refresh token rotation with family-based reuse detection.** `apps/api/src/auth/auth.service.ts` — token families, SHA-256 hashing before storage, automatic family revocation on reuse. This is production-grade auth design.

3. **Strict DTO validation everywhere.** `apps/api/src/main.ts` — `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true` on the global ValidationPipe. All DTOs use class-validator decorators. Injection attacks are effectively blocked at the input layer.

4. **Transactional attempt submission with idempotency.** `apps/api/src/attempts/attempts.service.ts` — uses TypeORM transactions, prevents duplicate scored attempts per user per challenge.

5. **Structured error envelope with stable codes.** `apps/api/src/filters/http-exception.filter.ts` — consistent `{ statusCode, message, error, requestId }` format. Stack traces suppressed in production.

6. **Clean monorepo structure.** `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json` — consistent `@bug-hunt/*` naming, `workspace:*` dependencies, TypeScript strict mode with aggressive compiler options.

7. **Multi-stage Dockerfiles.** `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `apps/web/Dockerfile` — `node:22-alpine`, corepack, frozen lockfile, dependency layer caching, production-only final stage. Textbook Dockerfile best practice.

8. **Comprehensive architecture documentation.** 12 docs in `docs/architecture/` covering system context, ERD, auth flow, challenge lifecycle, attempt & scoring, background jobs, observability, authorisation model, user flows, wireframes, component states, responsive design.

9. **10 Architecture Decision Records.** `docs/adr/ADR-001` through `ADR-010` — well-structured decisions covering monorepo tooling, modular monolith, auth model, OpenAPI client, PostgreSQL+TypeORM, background jobs, server-authoritative scoring, AI policy, changesets, observability.

10. **Good foreign key cascade strategy.** User-facing data (attempts, challenges) preserved with `SET NULL`; user-owned data (sessions) cascades with `CASCADE`. Well-thought-out in all 16 entities.

11. **UUID primary keys throughout.** All 16 entities use `@PrimaryGeneratedColumn('uuid')` — safe for client-side generation, no sequential information leakage, good for distributed systems.

12. **Proper index placement on foreign keys.** All `@ManyToOne` relations have `@Index()` decorators. Composite indexes on frequently queried column pairs (e.g., `['userId', 'challengeId']` on attempts).

13. **Helmet security headers.** `apps/api/src/main.ts` line 21 — X-Content-Type-Options, X-Frame-Options, Strict-Transport-Security out of the box.

14. **Body size limits.** `apps/api/src/main.ts` — 1MB limit on request bodies prevents payload-based DoS.

15. **Excellent `.env.example`.** 42 lines documenting all environment variables with sensible defaults and clear comments across Database, Redis, JWT, Bcrypt, API, Web, SMTP, Worker sections.

16. **Local dev environment with docker-compose.** `docker-compose.yml` — PostgreSQL 16, Redis 7, MailHog for email testing, healthchecks for service ordering, persistent volumes.

17. **Scoring service tests are exemplary.** `apps/api/src/scoring/scoring.service.spec.ts` — 205 lines, 11 test cases covering all difficulty multipliers, edge cases, streak capping, incorrect answers. Gold standard for this project.

18. **Contributing guide is thorough.** `CONTRIBUTING.md` — prerequisites, setup, code style, naming conventions, git workflow, conventional commits, PR process, testing guidance, ADR process.

19. **Attempt ownership guard with admin bypass.** `apps/api/src/attempts/guards/attempt-ownership.guard.ts` — users can only view/submit their own attempts, admins can view all.

20. **Observability package exists (foundation).** `packages/observability/src/index.ts` — Pino-based structured JSON logger with configurable log levels. Foundation for expansion to metrics and tracing.

---

## Top 20 Weaknesses

1. **Privilege escalation: any MEMBER can publish/review/schedule/archive challenges.** `apps/api/src/challenges/challenges.controller.ts` lines 124-182 — `@UseGuards(JwtAuthGuard)` without `RolesGuard`. The guard exists but is not applied. **Severity: Critical** (OWASP A01:2021).

2. **Privilege escalation: any MEMBER can create challenges.** `apps/api/src/challenges/challenges.controller.ts` lines 72-82 — no EDITOR/ADMIN role check on `@Post()`. **Severity: Critical**.

3. **Frontend is non-existent — 3 files, ~24 lines of code.** `apps/web/src/` — only `layout.tsx`, `page.tsx`, `page.spec.tsx`. No routes, no components, no styling, no API integration, no auth UI. **Severity: Critical**.

4. **No database migrations exist.** `apps/api/src/database/data-source.ts` references `migrations: ['src/database/migrations/*.ts']` but the directory doesn't exist. The app cannot create its schema. **Severity: Critical**.

5. **Refresh token cookie never set — auth flow broken.** `apps/api/src/auth/auth.controller.ts` lines 41-60 — login generates refresh token but never calls `res.cookie()`. Refresh endpoint expects cookie that doesn't exist. **Severity: High**.

6. **Rate limiting is decorative — `@Throttle` without `ThrottlerGuard`.** `apps/api/src/auth/auth.controller.ts` — decorators present but no guard applied globally or per-route. Login brute-force is unlimited. **Severity: High** (OWASP A07:2021).

7. **Client-controlled `timeTaken` enables score manipulation.** `apps/api/src/attempts/dto/submit-attempt.dto.ts` lines 17-22 — client submits `timeTaken: 0` for maximum bonus. Spec says "server-side only". **Severity: High**.

8. **Scoring formula deviates from spec.** `apps/api/src/scoring/scoring.constants.ts` — adds time bonus (50 max), streak bonus (50 max), difficulty multipliers (up to 3×). Spec: "correct=100, first-attempt=+20, no time bonus in v1". **Severity: High**.

9. **N+1 query in leaderboard.** `apps/api/src/leaderboard/leaderboard.service.ts` lines 109-122 — loops over entries issuing individual `findOneBy` for each user. 50 entries = 50+1 queries. **Severity: High**.

10. **Broken `cleanupExpired` session method.** `apps/api/src/sessions/sessions.service.ts` lines 97-102 — passes `new Date()` as `IsNull()` return type via unsafe cast. Deletes nothing or behaves unpredictably. **Severity: High**.

11. **3 of 7 test files are placeholders.** `apps/api/src/health/health.controller.spec.ts`, `apps/worker/src/worker.module.spec.ts`, `apps/web/src/app/page.spec.tsx` — all contain `expect(true).toBe(true)`. **Severity: High**.

12. **Zero integration tests.** All tests use `vi.fn()` mocks with `as any` assertions. No Testcontainers, no real database tests, no real Redis tests. **Severity: High**.

13. **No vitest configuration or coverage enforcement.** Zero `vitest.config.ts` files anywhere. Testing strategy mandates 90% line/80% branch — none enforced. **Severity: High**.

14. **Worker is not a NestJS application.** `apps/worker/src/worker.module.ts` — plain class, no DI, creates own IORedis. Can't share database, config, or domain services with the API. **Severity: Medium**.

15. **Challenge list exposes internal states publicly.** `apps/api/src/challenges/challenges.controller.ts` lines 39-56 — `ListChallengesDto` accepts `DRAFT`, `IN_REVIEW`, `REJECTED`. Unauthenticated users can enumerate drafts. **Severity: Medium** (OWASP A01:2021).

16. **Audit interceptor captures no state.** `apps/api/src/audit/audit.interceptor.ts` lines 61-77 — `before: null, after: null` on every log. Fire-and-forget `.catch(() => {})` silently swallows failures. **Severity: Medium**.

17. **No Dependabot or CodeQL security scanning.** `.github/` contains only `ci.yml`. No automated dependency updates, no SAST. **Severity: Medium**.

18. **`@bug-hunt/ui` package has zero React components.** `packages/ui/src/index.ts` — only `cn()`, `formatDate()`, `formatRelativeTime()`. No Button, Card, Input, CodeBlock, Timer. **Severity: Medium**.

19. **Missing `SECURITY.md` referenced in README.** `README.md` line 210 links to `SECURITY.md` — file doesn't exist. Broken link on the public-facing README. **Severity: Low**.

20. **Hardcoded JWT secret fallback.** `apps/api/src/auth/auth.module.ts` line 18 — `?? 'dev-access-secret-change-me'`. If env var missing, app silently uses a publicly known secret. **Severity: High**.

---

## Top 20 Highest ROI Improvements

| # | Improvement | Effort | Impact | Files |
|---|------------|--------|--------|-------|
| 1 | Add `RolesGuard` + `@Roles()` to challenge admin endpoints | 30 min | Fixes privilege escalation (Critical) | `challenges.controller.ts` |
| 2 | Add `RolesGuard` + `@Roles('EDITOR','ADMIN')` to challenge create | 15 min | Fixes privilege escalation (Critical) | `challenges.controller.ts` |
| 3 | Set refresh token as HttpOnly cookie in login/refresh handlers | 1 hour | Fixes broken auth flow | `auth.controller.ts` |
| 4 | Generate initial TypeORM migrations for all 16 entities | 1 hour | App can actually start with a database | `apps/api/src/database/migrations/` |
| 5 | Wire `ThrottlerGuard` globally in `main.ts` | 30 min | Enables rate limiting (currently decorative) | `main.ts` |
| 6 | Use `config.getOrThrow('jwt.accessSecret')` instead of fallback | 15 min | Fails fast instead of silently using weak secret | `auth.module.ts`, `jwt.strategy.ts` |
| 7 | Fix `cleanupExpired` to use `LessThan(new Date())` | 15 min | Session cleanup actually works | `sessions.service.ts` |
| 8 | Compute `timeTaken` server-side from attempt creation | 2 hours | Eliminates score manipulation vector | `attempts.service.ts`, `submit-attempt.dto.ts` |
| 9 | Fix leaderboard N+1 with JOIN query | 1 hour | Eliminates 50-query page loads | `leaderboard.service.ts` |
| 10 | Filter public challenge list to `PUBLISHED` only | 30 min | Prevents draft enumeration | `challenges.controller.ts` |
| 11 | Create `vitest.config.ts` per package with coverage thresholds | 1 hour | Enables coverage enforcement | All packages |
| 12 | Replace 3 placeholder tests with real assertions | 2 hours | Actual regression protection | `health.controller.spec.ts`, `worker.module.spec.ts`, `page.spec.tsx` |
| 13 | Add `web` to CI Docker build matrix | 5 min | Catches web Dockerfile breaks | `.github/workflows/ci.yml` |
| 14 | Create `SECURITY.md` (referenced in README, doesn't exist) | 30 min | Fixes broken link, adds security policy | `SECURITY.md` |
| 15 | Delete dead code: `apps/api/src/config/jwt.config.ts` | 5 min | Eliminates config confusion | `jwt.config.ts` |
| 16 | Remove duplicate index on `['userId', 'challengeId']` | 10 min | Saves write performance and storage | `attempt.entity.ts` |
| 17 | Add `@Throttle` guard to auth controller | 30 min | Brute-force protection on login | `auth.controller.ts` |
| 18 | Add Dependabot config | 15 min | Automated security dependency updates | `.github/dependabot.yml` |
| 19 | Add CodeQL scanning workflow | 15 min | Static security analysis in CI | `.github/workflows/codeql.yml` |
| 20 | Install `@changesets/cli` and create `.changeset/config.json` | 30 min | Implements ADR-009, enables release workflow | `.changeset/config.json` |

---

## Top 20 Nice-to-have Improvements

1. Install Tailwind CSS and create `globals.css` + theme tokens for the frontend
2. Build `@bug-hunt/ui` component library — Button, Card, Input, CodeBlock, Timer, Navbar
3. Create App Router pages — `/challenge/[slug]`, `/auth/login`, `/auth/register`, `/leaderboard`, `/profile`, `/admin`
4. Add `react-hook-form` + `zod` for form validation
5. Add Framer Motion animations for score/streak/timer feedback
6. Implement dark theme with CSS variables and `next-themes`
7. Add `loading.tsx`, `error.tsx`, `not-found.tsx` for Next.js App Router
8. Implement password reset flow with expiring tokens
9. Add email verification flow
10. Implement materialized leaderboard using the existing `LeaderboardEntry` entity
11. Add user suspension fields and admin endpoint
12. Implement user-submitted challenge reports (`Report` entity per spec §4.7)
13. Convert worker to proper NestJS application for service sharing
14. Add Turbo remote caching for CI performance
15. Add PR and issue templates to `.github/`
16. Add `CODEOWNERS` for automatic reviewer assignment
17. Add `gitleaks` secret scanning to CI
18. Create deployment pipeline (push images, deploy to staging)
19. Add Open Graph images, favicon, per-page metadata for SEO
20. Add CSP directives to helmet configuration

---

## Top 20 Refactoring Opportunities

1. **Introduce repository interfaces.** Before: services inject `Repository<T>` directly. After: services depend on `IChallengeRepository`, `IAttemptRepository` interfaces. TypeORM implementations behind interfaces. Enables unit testing without TypeORM mocking.

2. **Extract domain logic from services.** Before: `challenges.service.ts` mixes state machine, validation, and persistence. After: `ChallengeStateMachine` class with `transition(current, target)` method. Services orchestrate, domain objects enforce rules.

3. **Materialize leaderboard.** Before: `leaderboard.service.ts` aggregates from `attempts` on every request (N+1). After: background job populates `leaderboard_entries` table. Service reads from materialized table with single query.

4. **Split `toPublic` and `toAuthResponse`.** Before: `users.service.ts` `toPublic()` includes email. After: `toAuthResponse()` for login (includes email), `toPublic()` for profiles/leaderboard (excludes email).

5. **Fix AllExceptionsFilter re-throw pattern.** Before: filter re-throws `HttpException`. After: use `@Catch()` only for non-HttpException, or chain filters explicitly with `app.useGlobalFilters(new HttpExceptionFilter(), new AllExceptionsFilter())`.

6. **Consolidate JWT config.** Before: `configuration.ts` and `jwt.config.ts` both register JWT config. After: delete `jwt.config.ts`, keep `configuration.ts` as single source of truth.

7. **Replace `as any` test mocks with typed mocks.** Before: `} as any;` in every test file. After: `const mockUsersService: Pick<UsersService, 'findByEmail' | 'findById'> = { ... }`. Or use `vitest-mock-extended`.

8. **Make audit interceptor capture state.** Before: `before: null, after: null`. After: interceptor captures entity before handler, captures response after handler. Remove `.catch(() => {})`.

9. **Add CHECK constraints for enum columns.** Before: `difficulty` is `varchar(50)` with no DB constraint. After: `ALTER TABLE challenges ADD CONSTRAINT chk_difficulty CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD'))`.

10. **Make `selectedOptionId` nullable.** Before: NOT NULL column set to `''` on creation. After: `nullable: true`, set to `null` on creation, required on submission.

11. **Add covering index for leaderboard.** Before: no index covers `(user_id, is_guest, score)`. After: partial index `@Index(['userId'], { where: '"is_guest" = false' })` or composite `@Index(['userId', 'score'])`.

12. **Add `createdAt` index on notifications.** Before: `@Index(['userId', 'read'])` doesn't cover ORDER BY. After: `@Index(['userId', 'read', 'createdAt'])`.

13. **Fix Swagger path double-prefix.** Before: Swagger at `/api/v1/api/docs`. After: set swagger path to `docs` (becomes `/api/v1/docs`) or exclude from global prefix.

14. **Add `createdAt` index on audit logs.** Before: no index for date-range queries. After: `@Index(['createdAt'])` for `ORDER BY created_at DESC` with date filters.

15. **Remove redundant `@Index()` on ChallengeTag.** Before: individual `@Index()` on relation properties + composite unique. After: keep only composite unique `@Index(['challengeId', 'tagId'], { unique: true })`.

16. **Wire `RATE_LIMITS` constants to actual guard.** Before: constants defined in `rate-limit.constants.ts` but unused. After: custom guard reads `@Throttle` metadata and enforces limits from constants.

17. **Docker Compose: bind Redis/Postgres to 127.0.0.1.** Before: `ports: ["5432:5432"]` exposes to all interfaces. After: `ports: ["127.0.0.1:5432:5432"]` for dev-only host access.

18. **Add `USER node` to Docker runner stages.** Before: containers run as root. After: `USER node` in runner stage for least-privilege.

19. **Implement proper pnpm store caching in CI.** Before: caching `node_modules` (fragile). After: cache pnpm's content-addressable store via `pnpm/action-setup@v4`.

20. **Add `output: 'standalone'` to `next.config.ts`.** Before: missing config, Dockerfile copies `.next/standalone` that doesn't exist. After: `output: 'standalone'` generates the standalone build.

---

## Top 20 Engineering Lessons Learned

1. **Guards without application are security theater.** The `RolesGuard` exists and works — but it's not applied to the endpoints that need it. Having the guard code means nothing if the controller doesn't use it. Always verify guard application, not just guard existence.

2. **Broken auth flows are invisible without E2E tests.** The refresh token cookie is generated but never set. Unit tests mock the cookie. Only an HTTP-level test would catch this. E2E tests are not optional for auth.

3. **`as any` in tests defeats TypeScript.** Every `as any` assertion is a hole in type safety. If a service's constructor signature changes, `as any` mocks won't catch it. Use typed mocks or `vitest-mock-extended`.

4. **Client-trusted input for scoring is a game-killer.** Accepting `timeTaken` from the client is functionally equivalent to accepting a raw score. In any game or competitive system, all scoring inputs must be server-computed.

5. **Decorative configuration is worse than no configuration.** `@Throttle` decorators without `ThrottlerGuard` create a false sense of security. Developers see the decorator and assume rate limiting works. Either wire it up or remove it.

6. **Placeholder tests create false confidence.** `expect(true).toBe(true)` passes regardless of code changes. It inflates test count without providing regression protection. Placeholder tests should be flagged in CI as failures.

7. **Migrations are not optional for a migration-driven project.** The spec says "migration-driven" but no migrations exist. Without them, `synchronize: false` means the app can't create its schema. The app literally cannot start against a fresh database.

8. **Dead code creates confusion about authority.** `jwt.config.ts` and `LeaderboardEntry` entity both exist but are unused. New developers can't tell which config is authoritative or whether the leaderboard is materialized. Delete dead code aggressively.

9. **N+1 queries are a linear time bomb.** The leaderboard N+1 works fine with 10 users. With 10,000 users, it's 10,001 queries per page load. Fix N+1s early — they only get harder to fix as the codebase grows.

10. **Spec deviations should be documented, not silently implemented.** The scoring formula adds time bonus, streak bonus, and difficulty multipliers that the spec explicitly excludes for v1. Undocumented deviations create confusion about what's intentional and what's a bug.

11. **Near-empty packages waste cognitive overhead.** `packages/ui`, `packages/test-kit`, `packages/observability`, `packages/api-client` all exist but provide negligible value. Every package in the monorepo is a decision to maintain. Either flesh them out or remove them.

12. **Docker Compose port exposure is a security footgun.** Exposing PostgreSQL (5432) and Redis (6379) to the host network allows any process to connect. Redis has no auth. Bind to `127.0.0.1` for dev, remove for production.

13. **Fallback secrets are a trap.** `'dev-access-secret-change-me'` as a JWT secret fallback means the app silently works with an insecure configuration. Fail fast with `getOrThrow()` — a crash on startup is infinitely better than a security breach in production.

14. **The frontend is not a separate project.** A backend-only project with a "frontend coming soon" skeleton is not a complete application. For a portfolio project, the frontend is what people see. It needs to exist.

15. **Audit logging without state capture is just noise.** Logging "user X did action Y on entity Z" without before/after state means you can't investigate incidents. The interceptor fires but captures nothing useful.

16. **Testing strategy documents don't test code.** The testing strategy doc is comprehensive and well-designed. Almost none of it is implemented. A strategy document without implementation is a wish list.

17. **CI without security scanning is incomplete.** No Dependabot, no CodeQL, no secret scanning. Dependencies accumulate vulnerabilities silently. Add security scanning early — it's cheaper than incident response.

18. **Hardcoded fallbacks in Docker Compose propagate to production.** `JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET:-change-me-in-production}` — if the env var isn't set in the deployment environment, the app runs with a known secret. Remove defaults for security-critical variables.

19. **Enum columns should be constrained at the database level.** Using `varchar` for `difficulty`, `state`, and `role` means the database accepts any string. TypeScript provides compile-time safety but not runtime safety. Add CHECK constraints.

20. **A monorepo without CODEOWNERS is a free-for-all.** Without ownership boundaries, anyone can merge changes to any package. For a monorepo with distinct domains (API, worker, web, shared packages), ownership boundaries prevent accidental cross-domain breakage.

---

## Verdict

**Would you make this repository PUBLIC today?**

### ❌ NO (but close to YES WITH MINOR CHANGES)

**Rationale:**

The project has solid architectural foundations — the NestJS modular monolith structure, challenge state machine, auth token rotation, and comprehensive documentation are genuinely good engineering. The portfolio score (7/10) and documentation score (7.5/10) reflect real quality. However, the repository is **not yet safe to make public** for the following reasons:

1. **Critical security vulnerabilities are exploitable.** Any authenticated user can publish, review, schedule, and archive challenges (privilege escalation). The refresh token flow is broken. Rate limiting doesn't work. These are not theoretical — they're immediately exploitable.
2. **The frontend doesn't exist.** A portfolio project with no visible application undermines the purpose of going public. The 3-file skeleton with a heading and a link is not a demo.
3. **The app cannot start against a fresh database.** No migrations exist. The spec requires migration-driven schema management, but `synchronize: false` + no migrations = the app crashes on startup.
4. **Tests provide false confidence.** 3 of 7 test files are `expect(true).toBe(true)`. Zero integration tests. Zero E2E tests. The testing strategy document describes a comprehensive test suite that doesn't exist.

**To reach YES WITH MINOR CHANGES:** Fix the 9 Phase 1 security items (~5.5 hours) + generate migrations (1 hour) + add a deployed demo. Total: ~8 hours of focused work.
4. **Tests provide false confidence.** 3 of 7 test files are `expect(true).toBe(true)`. Zero integration tests. Zero E2E tests. The testing strategy document describes a comprehensive test suite that doesn't exist.

**The remediation backlog below is prioritized by security > functionality > quality > polish.**

---

*Generated by Chief Reviewer — 2026-08-02*
