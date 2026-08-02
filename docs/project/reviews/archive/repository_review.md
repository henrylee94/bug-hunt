# Repository Review — Bug Hunt

**Reviewer:** Principal Engineer (Automated)
**Date:** 2026-08-02
**Scope:** Root config, monorepo structure, packages, dependency graph, naming, dead code
**Spec:** BUG_HUNT_HERMES_PROJECT_SPEC.md

---

## Score: 7/10

The monorepo structure is clean and follows the spec precisely. Workspace dependencies are well-organized with consistent `@bug-hunt/*` naming. TypeScript strict mode is enabled with aggressive checks. However, several packages are near-empty shells, there are no migrations despite a migration-driven spec requirement, and some dependency concerns exist.

---

## Findings

### Finding 1: No Migration Files Exist

- **Severity:** Critical
- **Evidence:** `find ... -path '*/migrations/*'` returns zero results. `apps/api/src/database/data-source.ts` line 11 references `migrations: ['src/database/migrations/*.ts']` but the directory doesn't exist.
- **Reason:** The spec explicitly requires "Database changes are migration-driven" (§3.8). Without migrations, schema management relies entirely on TypeORM `synchronize` (which is disabled) or manual SQL. There's no way to version-control schema changes or deploy reliably.
- **Recommendation:** Create `apps/api/src/database/migrations/` and generate initial migrations for all 16 entities. Set up `pnpm db:migrate` to actually work.

### Finding 2: Packages Are Near-Empty Shells

- **Severity:** High
- **Evidence:**
  - `packages/ui/src/index.ts`: Only exports `cn()`, `formatDate()`, `formatRelativeTime()` — no actual UI components
  - `packages/test-kit/src/index.ts`: Only exports `createMockDate()`, `generateRandomId()`, `sleep()`, `expectToThrow()` — no test helpers, no Testcontainers setup, no database fixtures
  - `packages/observability/src/index.ts`: Only exports a basic JSON logger — no metrics, no tracing, no health check utilities
  - `packages/api-client/src/index.ts`: Generic fetch wrapper with no typed endpoint methods
- **Reason:** These packages exist in the monorepo but provide negligible value. The spec calls for "generated TypeScript API client," "Testcontainers," and "observability foundations." None of these are meaningfully implemented.
- **Recommendation:** Either flesh these packages out to their spec requirements or remove them until they have real functionality. The `test-kit` package especially needs Testcontainers integration for database testing.

### Finding 3: `dist/` and `.turbo/` Directories Committed

- **Severity:** Medium
- **Evidence:** `apps/api/dist/`, `apps/web/.next/`, `apps/worker/dist/`, `packages/*/dist/`, `.turbo/cache/` all exist in the working tree. `.gitignore` may exclude them but they're present on disk alongside source.
- **Reason:** Build artifacts in the repo waste disk space and can cause confusion. The `.next` directory in particular can be large.
- **Recommendation:** Verify `.gitignore` covers all `dist/`, `.next/`, `.turbo/` patterns. Add `dist/` to `.gitignore` if not already covered.

### Finding 4: Dual JWT Configuration

- **Severity:** Medium
- **Evidence:**
  - `apps/api/src/config/configuration.ts` lines 16-24: Configures `jwt.accessSecret`, `jwt.accessExpiresIn`, `jwt.refreshSecret`, `jwt.refreshExpiresInMs`
  - `apps/api/src/config/jwt.config.ts` lines 1-6: Separate `registerAs('jwt', ...)` config with only `accessSecret` and `accessExpiresIn`
- **Reason:** Two different JWT config registrations (`configuration.ts` loads all JWT config, `jwt.config.ts` registers a subset under the same `'jwt'` namespace). The `jwtConfig` from `jwt.config.ts` is never imported anywhere — it's dead code that could cause confusion about which config is authoritative.
- **Recommendation:** Delete `apps/api/src/config/jwt.config.ts` since `configuration.ts` already handles all JWT config.

### Finding 5: No `CHANGELOG.md` or `.changeset` Config

- **Severity:** Medium
- **Evidence:** Spec §6 lists `CHANGELOG.md` and `.changeset/` in the repo structure. Neither exists. ADR-009 references Changesets but no `@changesets/cli` dependency exists in root `package.json`.
- **Reason:** The spec explicitly requires "Changesets and release management" (§2). Without changesets, there's no structured changelog or versioning workflow.
- **Recommendation:** Install `@changesets/cli`, create `.changeset/config.json`, and add `CHANGELOG.md`.

### Finding 6: Missing `SECURITY.md`, `CODE_OF_CONDUCT.md`

- **Severity:** Low
- **Evidence:** Spec §6 lists both files. Neither exists at the repo root.
- **Reason:** Portfolio repos should have these for professionalism. GitHub also uses `SECURITY.md` for security advisory workflows.
- **Recommendation:** Create both files. Use standard templates.

### Finding 7: No `tests/e2e/` or `tests/performance/` Directories

- **Severity:** Medium
- **Evidence:** Spec §6 lists `tests/e2e/` and `tests/performance/`. Neither directory exists. No Playwright config exists.
- **Reason:** The spec requires "testing at multiple levels" and "Playwright." Unit tests exist (`.spec.ts` files) but there's no integration or e2e test infrastructure.
- **Recommendation:** Create `tests/e2e/` with Playwright setup and at least one smoke test. Create `tests/performance/` with k6 or Artillery config.

### Finding 8: Naming Consistency Is Good

- **Severity:** Info
- **Evidence:** All packages use `@bug-hunt/*` scope. All workspace references use `workspace:*`. Entity files follow `*.entity.ts` pattern. Module files follow `*.module.ts`. Controller/service/spec patterns are consistent.
- **Reason:** This is a positive finding. The naming conventions are well-enforced.
- **Recommendation:** None needed.

### Finding 9: `ScoringBreakdown` Interface Has Fields Not in Spec

- **Severity:** Low
- **Evidence:** `packages/contracts/src/index.ts` lines 237-243 defines `ScoringBreakdown` with `timeBonus`, `streakBonus`, `difficultyMultiplier`. The spec (§4.5) says "No time bonus in version 1."
- **Reason:** The scoring system implements features beyond V1 scope. While not harmful, it creates a mismatch between spec and implementation.
- **Recommendation:** Either update the spec to reflect the expanded scoring model or simplify scoring to match V1 (correct=100, first-attempt=+20, incorrect=0).

### Finding 10: Turbo Cache in Repo

- **Severity:** Low
- **Evidence:** `.turbo/cache/` directory contains cached build artifacts (`81ceb0a46d7a58c9-meta.json`, `.tar.zst`).
- **Reason:** Turbo cache should be in `.gitignore`. These are machine-specific build artifacts.
- **Recommendation:** Ensure `.turbo/` is in `.gitignore`.

---

## Summary

The monorepo is structurally sound with good conventions. The `pnpm-workspace.yaml`, `turbo.json`, and `tsconfig.base.json` are correctly configured. The main gaps are: no migrations (critical for a migration-driven project), near-empty shared packages, missing repo governance files, and no e2e test infrastructure.

## Recommendations (Prioritized)

1. **Generate database migrations** for all 16 entities — this is the single biggest gap
2. **Flesh out `packages/test-kit`** with Testcontainers for integration testing
3. **Delete `apps/api/src/config/jwt.config.ts`** — dead code
4. **Install `@changesets/cli`** and create `.changeset/config.json`
5. **Create `SECURITY.md` and `CODE_OF_CONDUCT.md`**
6. **Set up Playwright** in `tests/e2e/`
7. **Flesh out `packages/api-client`** with typed endpoint methods
8. **Add observability foundations** to `packages/observability`
9. **Verify `.gitignore`** covers all build artifacts
10. **Reconcile scoring model** with V1 spec or update spec
