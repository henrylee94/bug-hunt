# Remediation Backlog — Bug Hunt

**Created:** 2026-08-02
**Verdict:** NOT READY FOR PUBLIC — see [final_review.md](./final_review.md)
**Priority:** Security → Functionality → Quality → Polish

---

## Phase 1: Security Critical (Must-fix before any public exposure)

| # | Item | Effort | Files | Review |
|---|------|--------|-------|--------|
| 1 | Add `RolesGuard` + `@Roles('ADMIN')` to review, schedule, publish, archive endpoints | 30 min | `apps/api/src/challenges/challenges.controller.ts` | Security, Architecture, Backend |
| 2 | Add `RolesGuard` + `@Roles('EDITOR','ADMIN')` to challenge create endpoint | 15 min | `apps/api/src/challenges/challenges.controller.ts` | Security, Architecture, Backend |
| 3 | Set refresh token as `HttpOnly`, `Secure`, `SameSite=strict` cookie in login and refresh handlers | 1 hour | `apps/api/src/auth/auth.controller.ts` | Security, Architecture, Backend |
| 4 | Use `config.getOrThrow('jwt.accessSecret')` — fail on startup if secret is weak/missing | 15 min | `apps/api/src/auth/auth.module.ts`, `apps/api/src/auth/strategies/jwt.strategy.ts` | Security |
| 5 | Wire `ThrottlerGuard` globally in `main.ts` to enforce `@Throttle` decorators | 30 min | `apps/api/src/main.ts` | Security, Backend |
| 6 | Compute `timeTaken` server-side from attempt creation timestamp; remove from DTO | 2 hours | `apps/api/src/attempts/attempts.service.ts`, `apps/api/src/attempts/dto/submit-attempt.dto.ts` | Security, Backend |
| 7 | Filter public challenge list to `state=PUBLISHED` for unauthenticated users | 30 min | `apps/api/src/challenges/challenges.controller.ts` | Security, Backend |
| 8 | Remove `ports` from docker-compose postgres/redis or bind to `127.0.0.1` | 5 min | `docker-compose.yml` | Security, CI/CD |
| 9 | Add `cookie-parser` middleware to `main.ts` | 5 min | `apps/api/src/main.ts` | Security, Architecture |

**Phase 1 total: ~5.5 hours**

---

## Phase 2: Core Functionality (Must-fix for a working application)

| # | Item | Effort | Files | Review |
|---|------|--------|-------|--------|
| 10 | Generate initial TypeORM migrations for all 16 entities | 1 hour | `apps/api/src/database/migrations/` | Database, Repository |
| 11 | Fix `cleanupExpired` session method — use `LessThan(new Date())` | 15 min | `apps/api/src/sessions/sessions.service.ts` | Architecture, Database |
| 12 | Fix leaderboard N+1 query — JOIN user data in single query | 1 hour | `apps/api/src/leaderboard/leaderboard.service.ts` | Architecture, Backend |
| 13 | Create `SECURITY.md` (referenced in README, doesn't exist) | 30 min | `SECURITY.md` | Repository |
| 14 | Delete dead code: `apps/api/src/config/jwt.config.ts` | 5 min | `apps/api/src/config/jwt.config.ts` | Repository |
| 15 | Install `@changesets/cli` and create `.changeset/config.json` | 30 min | `.changeset/config.json` | Repository, CI/CD |
| 16 | Add Dependabot config for npm, Docker, and GitHub Actions | 15 min | `.github/dependabot.yml` | CI/CD |
| 17 | Add CodeQL scanning workflow | 15 min | `.github/workflows/codeql.yml` | CI/CD |
| 18 | Add `web` to CI Docker build matrix | 5 min | `.github/workflows/ci.yml` | CI/CD |
| 19 | Add `output: 'standalone'` to `next.config.ts` | 5 min | `apps/web/next.config.ts` | Frontend, CI/CD |
| 20 | Align scoring formula with spec (100 + 20 first-attempt, no time bonus for v1) | 1 hour | `apps/api/src/scoring/scoring.constants.ts`, `apps/api/src/scoring/scoring.service.ts` | Backend |
| 21 | Add CHECK constraints for difficulty, state, and role columns via migration | 30 min | Migration file | Database |
| 22 | Make `selectedOptionId` nullable — `''` is semantically wrong | 15 min | `apps/api/src/attempts/entities/attempt.entity.ts` | Database |
| 23 | Remove duplicate index on `['userId', 'challengeId']` | 10 min | `apps/api/src/attempts/entities/attempt.entity.ts` | Database |
| 24 | Fix Swagger path double-prefix (`/api/v1/api/docs` → `/api/v1/docs`) | 15 min | `apps/api/src/main.ts` or `apps/api/src/swagger.ts` | Architecture |
| 25 | Add user suspension fields to User entity and check in login | 2 hours | `apps/api/src/users/entities/user.entity.ts`, `apps/api/src/auth/auth.service.ts`, `apps/api/src/admin/admin.controller.ts` | Security, Backend |

**Phase 2 total: ~9 hours**

---

## Phase 3: Testing & Quality (Must-fix before claiming production-ready)

| # | Item | Effort | Files | Review |
|---|------|--------|-------|--------|
| 26 | Create `vitest.config.ts` per package with coverage thresholds | 1 hour | All packages | Testing |
| 27 | Replace 3 placeholder tests with real assertions | 2 hours | `health.controller.spec.ts`, `worker.module.spec.ts`, `page.spec.tsx` | Testing |
| 28 | Write auth controller tests (register, login, refresh, logout) | 3 hours | `apps/api/src/auth/auth.controller.spec.ts` | Testing, Security |
| 29 | Write challenges controller tests (CRUD, transitions, guards) | 3 hours | `apps/api/src/challenges/challenges.controller.spec.ts` | Testing |
| 30 | Implement test-kit factories — `createUser()`, `createChallenge()`, `createAttempt()` | 2 hours | `packages/test-kit/src/` | Testing |
| 31 | Add Testcontainers integration tests for auth flow | 3 hours | `apps/api/test/integration/auth.integration.spec.ts` | Testing |
| 32 | Add Testcontainers integration tests for challenge lifecycle | 3 hours | `apps/api/test/integration/challenges.integration.spec.ts` | Testing |
| 33 | Remove `as any` assertions — use typed mocks or `vitest-mock-extended` | 2 hours | All `*.spec.ts` files | Testing |
| 34 | Write admin guard tests | 1 hour | `apps/api/src/admin/guards/admin.guard.spec.ts` | Testing, Security |
| 35 | Write exception filter tests | 1 hour | `apps/api/src/filters/http-exception.filter.spec.ts` | Testing |
| 36 | Add covering index on attempts for leaderboard queries | 15 min | `apps/api/src/attempts/entities/attempt.entity.ts` | Database |
| 37 | Add `createdAt` index on audit logs | 15 min | `apps/api/src/audit/entities/audit-log.entity.ts` | Database |
| 38 | Add `createdAt` to notifications composite index | 15 min | `apps/api/src/notifications/entities/notification.entity.ts` | Database |
| 39 | Fix audit interceptor to capture before/after state | 2 hours | `apps/api/src/audit/audit.interceptor.ts` | Backend, Security |

**Phase 3 total: ~24 hours**

---

## Phase 4: Frontend Build-out (Must-fix for portfolio)

| # | Item | Effort | Files | Review |
|---|------|--------|-------|--------|
| 40 | Install Tailwind CSS, create `globals.css` + theme tokens | 1 hour | `apps/web/` | Frontend |
| 41 | Build `@bug-hunt/ui` component library (Button, Card, Input, CodeBlock, Timer, Navbar) | 8 hours | `packages/ui/` | Frontend |
| 42 | Create auth flow — AuthProvider, login/register forms, JWT handling, route guards | 6 hours | `apps/web/src/` | Frontend, Security |
| 43 | Create challenge page with code display, option selection, timer, scoring | 6 hours | `apps/web/src/app/challenge/` | Frontend |
| 44 | Create leaderboard page | 3 hours | `apps/web/src/app/leaderboard/` | Frontend |
| 45 | Create profile page | 3 hours | `apps/web/src/app/profile/` | Frontend |
| 46 | Create admin panel (challenge management, user management) | 6 hours | `apps/web/src/app/admin/` | Frontend |
| 47 | Wire React Query + `@bug-hunt/api-client` for data fetching | 3 hours | `apps/web/src/` | Frontend |
| 48 | Add loading/error states — `loading.tsx`, `error.tsx`, skeleton screens | 2 hours | `apps/web/src/` | Frontend |
| 49 | Add accessibility — ARIA attributes, keyboard nav, focus management, skip-nav | 3 hours | `apps/web/src/` | Frontend |
| 50 | Add responsive design — mobile-first layout, code snippet scrolling | 2 hours | `apps/web/src/` | Frontend |
| 51 | Add dark theme with CSS variables and `next-themes` | 2 hours | `apps/web/src/` | Frontend |
| 52 | Add Framer Motion animations for score/streak/timer | 2 hours | `apps/web/src/` | Frontend |

**Phase 4 total: ~47 hours**

---

## Phase 5: Architecture Improvements (Should-fix for maintainability)

| # | Item | Effort | Files | Review |
|---|------|--------|-------|--------|
| 53 | Introduce repository interfaces — `IChallengeRepository`, `IAttemptRepository` | 4 hours | `apps/api/src/` | Architecture |
| 54 | Extract domain logic — `ChallengeStateMachine` class | 3 hours | `apps/api/src/challenges/` | Architecture |
| 55 | Implement materialized leaderboard using existing `LeaderboardEntry` entity | 4 hours | `apps/api/src/leaderboard/`, worker | Architecture, Database |
| 56 | Convert worker to NestJS application | 3 hours | `apps/worker/` | Architecture |
| 57 | Implement user-submitted challenge reports (Report entity per spec §4.7) | 3 hours | `apps/api/src/reports/` | Architecture, Backend |
| 58 | Split `toPublic` into `toAuthResponse()` and `toPublic()` | 30 min | `apps/api/src/users/users.service.ts` | Backend |
| 59 | Add password reset flow with expiring tokens | 4 hours | `apps/api/src/auth/` | Security, Backend |
| 60 | Add email verification flow | 3 hours | `apps/api/src/auth/` | Security, Backend |

**Phase 5 total: ~24.5 hours**

---

## Phase 6: CI/CD & DevOps Polish (Should-fix for professional presentation)

| # | Item | Effort | Files | Review |
|---|------|--------|-------|--------|
| 61 | Fix pnpm cache strategy — cache pnpm store, not node_modules | 30 min | `.github/workflows/ci.yml` | CI/CD |
| 62 | Enable Turbo remote caching | 1 hour | `.github/workflows/ci.yml` | CI/CD |
| 63 | Create deployment workflow (push images, deploy to staging) | 4 hours | `.github/workflows/deploy.yml` | CI/CD |
| 64 | Create release workflow with changelog | 2 hours | `.github/workflows/release.yml` | CI/CD |
| 65 | Add PR + issue templates | 30 min | `.github/` | CI/CD |
| 66 | Add `CODEOWNERS` | 15 min | `.github/CODEOWNERS` | CI/CD |
| 67 | Add `gitleaks` secret scanning to CI | 15 min | `.github/workflows/ci.yml` | CI/CD, Security |
| 68 | Add `USER node` to Docker runner stages | 15 min | All Dockerfiles | CI/CD, Security |
| 69 | Add healthcheck to worker Dockerfile | 15 min | `apps/worker/Dockerfile` | CI/CD |
| 70 | Build job dependency fix — depend on lint + test, not just typecheck | 5 min | `.github/workflows/ci.yml` | CI/CD |

**Phase 6 total: ~8.5 hours**

---

## Effort Summary

| Phase | Items | Effort | Priority |
|-------|-------|--------|----------|
| 1. Security Critical | 9 | ~5.5 hours | 🔴 Must-fix |
| 2. Core Functionality | 16 | ~9 hours | 🔴 Must-fix |
| 3. Testing & Quality | 14 | ~24 hours | 🟡 Should-fix |
| 4. Frontend Build-out | 13 | ~47 hours | 🟡 Should-fix (portfolio) |
| 5. Architecture Improvements | 8 | ~24.5 hours | 🟢 Nice-to-have |
| 6. CI/CD & DevOps Polish | 10 | ~8.5 hours | 🟢 Nice-to-have |
| **Total** | **70** | **~118.5 hours** | |

> **Minimum for public exposure (Phases 1-2):** ~14.5 hours
> **Minimum for portfolio quality (Phases 1-4):** ~85.5 hours
> **Full remediation (Phases 1-6):** ~118.5 hours

---

## Decision Gate

The repository can be made public after completing **Phase 1 (Security Critical)** and **Phase 2 (Core Functionality)**. At that point:
- All critical security vulnerabilities are patched
- The app can start against a fresh database
- Auth flow works end-to-end
- Scoring is server-authoritative

For **portfolio quality**, Phases 3-4 are also required — the frontend must exist and tests must provide real regression protection.

---

*Generated by Chief Reviewer — 2026-08-02*
