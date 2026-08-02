# Testing Review

## Score: 3/10

Reviewed: All `*.spec.ts` and `*.test.ts` files across the monorepo, `docs/engineering-standards/testing-strategy.md`, `packages/test-kit/src/`, vitest configuration (none found)

---

## Findings

### Finding 1: No vitest Configuration Files Anywhere

- **Severity:** Critical
- **Evidence:** Zero `vitest.config.ts` or `vitest.workspace.ts` files found in the entire project. Tests run via `vitest run` in each package's `package.json` but use default vitest config.
- **Reason:** No coverage thresholds are enforced (the testing strategy mandates 90% line/80% branch for domain, 80%/70% for services, 70% for infra — none of this is configured). No test environment setup (jsdom for frontend, node for backend). No path aliases configured for test resolution.
- **Recommendation:** Create `vitest.config.ts` per app/package with:
  ```ts
  export default defineConfig({
    test: {
      coverage: { provider: 'v8', thresholds: { lines: 80, branches: 70 } },
      environment: 'node', // or 'jsdom' for web
    },
  });
  ```
  Create `vitest.workspace.ts` at root to coordinate all packages.

### Finding 2: 3 of 7 Test Files Are Placeholders

- **Severity:** Critical
- **Evidence:**
  - `apps/api/src/health/health.controller.spec.ts` (7 lines): `expect(true).toBe(true)`
  - `apps/worker/src/worker.module.spec.ts` (7 lines): `expect(true).toBe(true)`
  - `apps/web/src/app/page.spec.tsx` (7 lines): `expect(true).toBe(true)`
- **Reason:** These tests always pass regardless of code changes. They provide zero regression protection. The health controller has actual logic (Redis + Postgres health indicators) that is untested. The worker module has BullMQ job processors that are untested.
- **Recommendation:** Replace each placeholder with meaningful tests:
  - Health controller: test `/api/v1/health` returns status, test degraded state when Redis is down
  - Worker module: test job processor registration, test graceful shutdown
  - Web page: test component renders with correct heading and link

### Finding 3: Zero Integration Tests

- **Severity:** Critical
- **Evidence:** All existing tests use manual mocks (`vi.fn()`, `as any` type assertions). No Testcontainers setup. No real database tests. No real Redis tests. The testing strategy describes Testcontainers per suite but none are implemented.
- **Reason:** Unit tests with mocks verify implementation, not behavior. The auth service tests mock bcrypt, JWT, user repo, session repo — they test that the service calls mocks correctly, not that authentication actually works end-to-end.
- **Recommendation:** Add Testcontainers for PostgreSQL and Redis. Write integration tests that:
  - Actually create users in the DB and verify password hashing
  - Actually create sessions and verify token rotation
  - Actually run challenge queries and verify pagination
  - Test TypeORM entity constraints (unique slugs, FK integrity)

### Finding 4: Zero E2E Tests

- **Severity:** Critical
- **Evidence:** No E2E test files found. No Playwright, Cypress, or Supertest setup. The testing strategy describes E2E flows (register → login → play → profile) with seed data but none are implemented.
- **Reason:** No end-to-end verification that the API contract works as expected through HTTP. Controller tests, route guards, middleware, and error handling are untested at the HTTP layer.
- **Recommendation:** Add Supertest for API E2E tests. Create `apps/api/test/e2e/` with:
  - `auth.e2e.ts`: register → verify email → login → refresh → logout
  - `challenges.e2e.ts`: create → review → publish → attempt → score
  - `leaderboard.e2e.ts`: daily rankings after multiple users play
  Use the seed data from the testing strategy document.

### Finding 5: test-kit Package Is Minimal

- **Severity:** High
- **Evidence:** `packages/test-kit/src/index.ts` exports 3 functions: `createMockDate()`, `generateRandomId()`, `sleep()` (23 lines). The testing strategy describes a comprehensive test-kit with `database.ts`, `factories.ts`, `seeds.ts`, `redis.ts`, `http.ts`, `assertions.ts` — none of which exist.
- **Reason:** Without factories and test helpers, each test file manually constructs mock objects with `as any` type assertions. This is fragile (tests pass even when types change) and verbose (same mock setup repeated in every file).
- **Recommendation:** Implement the full test-kit as specified:
  - `factories.ts`: `createUser()`, `createChallenge()`, `createAttempt()` with sensible defaults
  - `database.ts`: `createTestDatabase()`, `truncateAll()`, `runMigrations()`
  - `http.ts`: `createTestApp()`, `authenticatedRequest()`
  - `assertions.ts`: `toHaveErrorCode()`, `toHaveValidationError()`

### Finding 6: All Service Tests Use `as any` Type Assertions

- **Severity:** High
- **Evidence:**
  - `auth.service.spec.ts` line 22: `} as any;`
  - `challenges.service.spec.ts` line 14: `} as any;`
  - `attempts.service.spec.ts` line 14-42: multiple `as any` assertions
- **Reason:** `as any` bypasses TypeScript's type checking. If the service's constructor signature changes (e.g., a new required dependency), the test won't catch it — it'll compile and potentially pass with a broken mock. This defeats the purpose of TypeScript.
- **Recommendation:** Define proper mock types that match the actual interfaces:
  ```ts
  const mockUsersService: Pick<UsersService, 'findByEmail' | 'findById' | 'create'> = {
    findByEmail: vi.fn(),
    // ...
  };
  ```
  Or use `vitest-mock-extended` for type-safe mocks.

### Finding 7: No Test Coverage for Controllers/Endpoints

- **Severity:** High
- **Evidence:** The testing strategy mandates "100% endpoint coverage (1 happy + 1 error per route)" for controllers. The only controller spec is `health.controller.spec.ts` which is a placeholder. No tests for:
  - `auth.controller.ts` (register, login, logout, refresh endpoints)
  - `challenges.controller.ts` (CRUD, transition, attempt endpoints)
  - `leaderboard.controller.ts` (daily/weekly/all-time rankings)
  - `profile.controller.ts` (user profile endpoints)
  - `admin.controller.ts` (admin operations)
  - `reports.controller.ts` (report lifecycle)
  - `notifications.controller.ts` (notification management)
  - `audit.controller.ts` (audit log queries)
- **Reason:** Controllers are the HTTP boundary. Guards, interceptors, validation pipes, and error filters are only exercised through controller tests. Without them, API contract bugs ship undetected.
- **Recommendation:** Write controller tests using `@nestjs/testing` Test module:
  ```ts
  const module = await Test.createTestingModule({
    controllers: [AuthController],
    providers: [/* mocked services */],
  }).compile();
  ```

### Finding 8: No Tests for Middleware, Guards, Interceptors, Filters

- **Severity:** High
- **Evidence:** The API has substantial cross-cutting code:
  - `apps/api/src/filters/all-exceptions.filter.ts`
  - `apps/api/src/filters/http-exception.filter.ts`
  - `apps/api/src/interceptors/timeout.interceptor.ts`
  - `apps/api/src/interceptors/transform-response.interceptor.ts`
  - `apps/api/src/rate-limit/decorators/rate-limit.decorator.ts`
  - `apps/api/src/admin/guards/admin.guard.ts`
  - `apps/api/src/audit/audit.interceptor.ts`
  - `apps/api/src/pipes/validation.pipe.ts`
  None have test files.
- **Reason:** These are the most bug-prone parts of a NestJS app. The exception filter determines what error responses look like. The admin guard protects admin routes. The rate limiter prevents abuse. All untested.
- **Recommendation:** Prioritize testing the admin guard (security-critical) and exception filters (user-facing). Test rate limiting behavior. Test validation pipe rejects invalid DTOs.

### Finding 9: No Tests for Database Entities or Migrations

- **Severity:** Medium
- **Evidence:** No test files for TypeORM entities. No migration test that verifies schema integrity. The `TRUNCATE_ORDER` in the testing strategy hints at complex FK relationships that could break silently.
- **Reason:** Entity definitions with TypeORM decorators define constraints, indices, and relationships. A misconfigured `@OneToMany` or missing index won't be caught without entity-level tests.
- **Recommendation:** Write migration smoke tests that run migrations up/down. Test entity relationships with actual DB operations. Verify unique constraints reject duplicates.

### Finding 10: Worker App Has Zero Meaningful Tests

- **Severity:** High
- **Evidence:** `apps/worker/src/worker.module.spec.ts` is a 7-line placeholder. The worker has only 3 source files (`main.ts`, `worker.module.ts`, `worker.module.spec.ts`). No job processor tests.
- **Reason:** The worker handles BullMQ jobs (email notifications, challenge scheduling, badge awarding). These are async, failure-prone operations that need careful testing — especially retry logic and dead-letter handling.
- **Recommendation:** Add BullMQ test utilities. Test each job processor in isolation. Test retry behavior. Test graceful shutdown. Test job failure scenarios.

### Finding 11: Scoring Service Tests Are Exemplary

- **Severity:** Info (positive)
- **Evidence:** `apps/api/src/scoring/scoring.service.spec.ts` (205 lines, 11 test cases):
  - Tests all difficulty multipliers (EASY 1.0x, MEDIUM 1.5x, HARD 2.0x, EXPERT 3.0x)
  - Tests edge cases (instant answer, full-time answer, mid-range)
  - Tests streak bonus capping at `STREAK_BONUS_MAX`
  - Tests incorrect answer returns 0 regardless of streak
  - Tests custom `maxTime` parameter
  - Verifies exact formula: `floor((base + timeBonus + streakBonus) * multiplier)`
- **Reason:** This is the gold standard for how tests should be written in this project. It tests the pure domain logic with exact expected values, covers all branches, and documents the formula.
- **Recommendation:** Use this as the template for all other service tests. The scoring service has no dependencies to mock, which makes it clean — other services should aim for the same clarity.

### Finding 12: Auth Service Tests Are Good But Missing Edge Cases

- **Severity:** Medium
- **Evidence:** `apps/api/src/auth/auth.service.spec.ts` (201 lines, 8 test cases) covers register, login, logout, refresh. But missing:
  - Refresh token reuse detection (only tests `isFamilyCompromised = true` → revoke, doesn't test the actual detection logic)
  - Expired session handling
  - Invalid JWT verification
  - Concurrent refresh token race condition
  - Registration with invalid email format
  - Password strength validation
- **Reason:** Auth is the most security-sensitive module. Edge cases in token rotation and session management are where vulnerabilities hide.
- **Recommendation:** Add tests for: expired refresh token → 401, reused refresh token → revoke family, concurrent refresh attempts, malformed JWT → 401.

---

## Summary

The testing infrastructure is in early stages. 3 of 7 test files are meaningless placeholders. The 4 real test files (auth, challenges, attempts, scoring) demonstrate good unit testing patterns with vitest mocks, but they only cover service-layer logic — no controller tests, no integration tests, no E2E tests. The testing strategy document is comprehensive and well-designed, but almost none of it is implemented. There are no vitest config files, no coverage enforcement, no Testcontainers, no test factories. The `@bug-hunt/test-kit` package has 3 utility functions instead of the full test infrastructure described in the strategy.

## Recommendations (prioritized)

1. **Create `vitest.config.ts`** per package with coverage thresholds matching the testing strategy
2. **Replace placeholder tests** — health controller, worker module, web page must have real assertions
3. **Implement test-kit factories** — `createUser()`, `createChallenge()`, `createAttempt()` to reduce mock boilerplate
4. **Add controller tests** — at minimum auth and challenges controllers (security-critical)
5. **Add Testcontainers integration tests** — PostgreSQL + Redis for auth flow and challenge CRUD
6. **Test cross-cutting concerns** — admin guard, exception filters, rate limiter, validation pipe
7. **Add E2E tests via Supertest** — full auth flow, challenge lifecycle, leaderboard
8. **Remove `as any` assertions** — use proper mock types or vitest-mock-extended
9. **Test worker job processors** — email sending, challenge scheduling, badge awarding
10. **Add migration smoke tests** — verify schema integrity on up/down
