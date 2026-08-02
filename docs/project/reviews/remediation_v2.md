# Remediation Backlog v2 — Bug Hunt

**Created:** 2026-08-02
**Based on:** Validated review findings (review_validation.md)
**Method:** Issues ranked by portfolio impact × security risk × engineering correctness, weighted by time-to-fix and recruiter visibility

---

## Top-Level Summary

| Metric | Count |
|--------|-------|
| Total confirmed issues | 12 |
| Total false positives | 4 (rate limiting, duplicate files, stubs claim, committed dist) |
| Total outdated findings | 0 |
| **Blockers (Phase A)** | 6 |
| **High ROI (Phase B)** | 6 |
| Nice improvements (Phase C) | 8 |
| Future enhancements (Phase D) | 12 |
| **Estimated total remediation** | ~38 hours |

---

## Phase A — Must Fix Before Public GitHub

**Blockers — these prevent safe public exposure. Estimated: ~8.5 hours**

| # | Issue | Effort | Portfolio Impact | Security Risk | Recruiter Visibility | Evidence |
|---|-------|--------|------------------|---------------|---------------------|----------|
| A-1 | **Add RolesGuard to challenge admin endpoints** — Any MEMBER can publish/review/schedule/archive challenges. `challenges.controller.ts` lines 124-182 use only `JwtAuthGuard`. `RolesGuard` exists at `auth/guards/roles.guard.ts` but is not applied. | 30 min | ★★★ | Critical | ★★★ | `challenges.controller.ts:124-182` |
| A-2 | **Add role check to challenge create endpoint** — Any MEMBER can create challenges. `challenges.controller.ts` line 72 — no `@Roles('EDITOR', 'ADMIN')`. | 15 min | ★★★ | Critical | ★★★ | `challenges.controller.ts:72-82` |
| A-3 | **Generate TypeORM migrations for all 16 entities** — App cannot start against a fresh database. `data-source.ts` references `migrations/` dir that doesn't exist. `synchronize: false` means no auto-schema. | 1.5 hr | ★★★ | High | ★★ | `database/data-source.ts:11` |
| A-4 | **Fix refresh token cookie flow** — Login never sets cookie, refresh reads from nonexistent cookie, no `cookie-parser` middleware. Auth is broken end-to-end. | 1.5 hr | ★★★ | High | ★★★ | `auth/auth.controller.ts:41-60,72` |
| A-5 | **Use `config.getOrThrow` for JWT secret** — Fallback `'dev-access-secret-change-me'` silently uses known-weak secret. `auth.module.ts:18`, `jwt.strategy.ts:25`. | 15 min | ★★ | High | ★★ | `auth/auth.module.ts:18` |
| A-6 | **Add `output: 'standalone'` to next.config.ts** — Dockerfile copies `.next/standalone` that doesn't exist. Web Docker build will fail. | 5 min | ★★ | — | ★★ | `apps/web/next.config.ts` |

---

## Phase B — High ROI

**Strongly recommended — fixes high-severity validated issues. Estimated: ~10.5 hours**

| # | Issue | Effort | Portfolio Impact | Security Risk | Recruiter Visibility | Evidence |
|---|-------|--------|------------------|---------------|---------------------|----------|
| B-1 | **Fix `cleanupExpired` session method** — `new Date() as unknown as IsNull` cast is nonsensical. Should use `LessThan(new Date())`. Session cleanup deletes nothing. | 15 min | ★★ | Medium | ★ | `sessions/sessions.service.ts:97-102` |
| B-2 | **Compute `timeTaken` server-side** — Client submits `timeTaken: 0` for max time bonus. Compute from attempt creation timestamp instead. | 2 hr | ★★★ | Medium | ★★★ | `attempts/dto/submit-attempt.dto.ts:19-22` |
| B-3 | **Fix leaderboard N+1 query** — 50 individual `findOneBy` per page load. Use JOIN or batch lookup. | 1 hr | ★★ | — | ★★ | `leaderboard/leaderboard.service.ts:109-122` |
| B-4 | **Align scoring formula with spec** — Spec says `100 + 20 (first attempt)`. Implementation adds time bonus (50), streak bonus (50), difficulty multiplier (up to 3×). Also has EXPERT difficulty not in contracts. | 1 hr | ★★ | — | ★★ | `scoring/scoring.constants.ts` |
| B-5 | **Replace 3 placeholder tests with real assertions** — `expect(true).toBe(true)` in health, worker, web specs provides zero regression protection. | 2 hr | ★★★ | — | ★★★ | `health.controller.spec.ts`, `worker.module.spec.ts`, `page.spec.tsx` |
| B-6 | **Filter public challenge list to PUBLISHED** — Unauthenticated users can query `state=DRAFT`. `ListChallengesDto` accepts all states. | 30 min | ★★ | Medium | ★★ | `challenges/dto/list-challenges.dto.ts` |

---

## Phase C — Nice Improvements

**Good engineering practices — improves code quality. Estimated: ~12 hours**

| # | Issue | Effort | Portfolio Impact | Security Risk | Recruiter Visibility | Evidence |
|---|-------|--------|------------------|---------------|---------------------|----------|
| C-1 | **Create `vitest.config.ts` per package** — No coverage thresholds enforced despite testing strategy mandating 90% line/80% branch. | 1 hr | ★★ | — | ★★ | No vitest config files anywhere |
| C-2 | **Fix ADR-003 SameSite inconsistency** — Token table says `Strict`, decision section says `Lax`. Developers copying from table get wrong value. | 10 min | ★ | — | ★ | `docs/adr/ADR-003:20,53` |
| C-3 | **Create SECURITY.md** — Referenced in README line 210 but file doesn't exist. Broken link on public-facing README. | 15 min | ★★ | — | ★★★ | `README.md:210` |
| C-4 | **Delete dead code: jwt.config.ts** — Never imported anywhere. Confusing alongside `configuration.ts`. | 5 min | ★ | — | ★ | `config/jwt.config.ts` |
| C-5 | **Remove duplicate index on attempts** — `@Index(['userId', 'challengeId'])` is redundant with the partial unique index on same columns. | 10 min | ★ | — | ★ | `attempts/entities/attempt.entity.ts:16-17` |
| C-6 | **Fix Swagger path double-prefix** — Global prefix `api/v1` + swagger setup `api/docs` = `/api/v1/api/docs`. Log says `/api/docs` (wrong). | 15 min | ★★ | — | ★★ | `main.ts:35`, `swagger.ts:62` |
| C-7 | **Add Dependabot + CodeQL** — No automated dependency updates or SAST scanning. | 30 min | ★★ | Medium | ★★ | `.github/` only has `ci.yml` |
| C-8 | **Fix `toPublic` email exposure** — Method named `toPublic` but includes email. Split into `toAuthResponse` (with email) and `toPublic` (without). | 15 min | ★ | Low | ★ | `users/users.service.ts:53-61` |

---

## Phase D — Future Enhancements

**Longer-term improvements — not blocking. Estimated: ~7 hours**

| # | Issue | Effort | Notes |
|---|-------|--------|-------|
| D-1 | Build `@bug-hunt/ui` component library (Button, Card, Input, CodeBlock, Timer) | 8 hr | Only 3 utility functions exist |
| D-2 | Create App Router pages (auth, challenge, leaderboard, admin) | 4 hr | Only placeholder page exists |
| D-3 | Add integration tests with Testcontainers | 3 hr | Zero integration tests |
| D-4 | Add E2E tests (Supertest or Playwright) | 3 hr | Zero E2E tests |
| D-5 | Convert worker to NestJS application | 2 hr | Plain class, no DI |
| D-6 | Implement materialized leaderboard (use existing LeaderboardEntry entity) | 2 hr | Entity exists but unused |
| D-7 | Add user suspension fields and endpoint | 2 hr | No suspension capability |
| D-8 | Create separate Report entity for user-submitted issues | 3 hr | Reports module is analytics only |
| D-9 | Add repository abstraction layer for testability | 4 hr | Services inject Repository<T> directly |
| D-10 | Make audit interceptor capture before/after state | 2 hr | Currently `before: null, after: null` |
| D-11 | Add CHECK constraints for difficulty/state/role columns | 1 hr | Using varchar with no DB validation |
| D-12 | Deploy live demo (Railway/Fly.io/Vercel) | 3 hr | Biggest portfolio impact |

---

## Validation Notes

This backlog is based on **validated** findings. The following items from the original remediation_backlog.md have been **removed or downgraded**:

| Original Item | Status | Reason |
|--------------|--------|--------|
| Wire ThrottlerGuard globally | **REMOVED** | FALSE_POSITIVE — already applied via APP_GUARD |
| Create duplicate dependency-versions.md | **REMOVED** | FALSE_POSITIVE — no duplicate exists |
| Fix "incomplete stubs" (badges, profile, notifications) | **DOWNGRADED** | PARTIALLY_CONFIRMED — these are fully implemented |
| Fix dist/.turbo "committed" files | **REMOVED** | FALSE_POSITIVE — properly gitignored |
| Add cookie-parser middleware | **MERGED** | Part of A-4 (refresh token cookie flow) |
| Add @Throttle guard to auth controller | **REMOVED** | FALSE_POSITIVE — rate limiting already works |

---

*Generated by Geewoni — 2026-08-02*
