# DECISION_LOG

## DEC-001: Project Location
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Project located at `/mnt/c/Users/henry/OneDrive/Desktop/personal/bug-hunt/`
**Rationale:** Desktop is under OneDrive (path includes "OneDrive"). Verified on WSL.

## DEC-002: Monorepo Tooling — Turborepo
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Use Turborepo 2.x for build orchestration over Nx.
**Rationale:** Simpler config, faster cold starts, pnpm-native. Aligns with "simple product, serious engineering."
**ADR:** ADR-001

## DEC-003: Modular Monolith
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Single NestJS application with domain modules. No microservices.
**Rationale:** Avoids distributed complexity for a team-of-one. Module boundaries enforce separation.
**ADR:** ADR-002

## DEC-004: Authentication — JWT + Rotating Refresh Tokens
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Short-lived access tokens (15 min) + rotating refresh tokens (7 day, HttpOnly cookie). Server-side sessions for revocation.
**Rationale:** Production-grade security without external auth providers.
**ADR:** ADR-003

## DEC-005: CSRF Protection — SameSite=Lax
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** SameSite=Lax on cookies. No separate CSRF token for v1.
**Rationale:** Modern browser protection. Safe for same-site requests.
**ADR:** ADR-003

## DEC-006: Database — PostgreSQL + TypeORM
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** PostgreSQL as primary database with TypeORM for ORM.
**Rationale:** ACID compliance, JSON support, mature ecosystem.
**ADR:** ADR-004

## DEC-007: Caching — Redis
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Redis for caching, sessions, and job queues.
**Rationale:** In-memory performance, pub/sub for real-time features.
**ADR:** ADR-005

## DEC-008: Background Jobs — BullMQ
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** BullMQ for background job processing.
**Rationale:** Redis-backed, reliable, retry logic built-in.
**ADR:** ADR-005

## DEC-009: Outbox Pattern — Deferred
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Full outbox pattern deferred to Phase 1. Direct job enqueue acceptable for v1 with single-process job producer.
**Rationale:** Over-engineered for v1. Revisit if reliability issues emerge.
**ADR:** ADR-006 (reviewed)

## DEC-010: AI-Assisted Development — Same Gates
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** AI-drafted code passes all normal review, test, and security gates. Same quality bar.
**Rationale:** Portfolio must demonstrate engineering judgment, not typing speed.
**ADR:** ADR-008

## DEC-011: Guest Play Security
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Guest attempts rate-limited (1/min per IP per challenge). Correct answer revealed after submission. Guest scores untrusted, not migrated.
**Rationale:** Allow frictionless play while preventing abuse.
**ADR:** ADR-003 (updated)

## DEC-012: Security Hardening — Authorization
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Added RolesGuard + @Roles(ADMIN) to all challenge admin endpoints (create, review, schedule, publish, archive).
**Rationale:** Prevents privilege escalation. Aligns with RBAC specification.
**Implementation:** PR-1 (fix(security): harden authorization and public challenge access)

## DEC-013: JWT Secret Validation
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Use ConfigService.getOrThrow() for JWT secrets. Application fails fast if not configured.
**Rationale:** Prevents accidental use of weak/default secrets in production.
**Implementation:** PR-1

## DEC-014: Public Challenge Filtering
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Filter public challenge list to only show PUBLISHED challenges.
**Rationale:** Prevents exposure of draft/archived content to unauthenticated users.
**Implementation:** PR-1

## DEC-015: TypeORM Migrations
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Create InitialSchema migration for all 16 entities. Manual migration creation for deterministic setup.
**Rationale:** Production databases need migration history. Auto-generation requires running database.
**Implementation:** PR-2 (build(infrastructure): add production migrations and standalone build support)

## DEC-016: Next.js Standalone Build
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Added output: 'standalone' to next.config.ts for Docker-compatible builds.
**Rationale:** Reduces Docker image size, improves deployment speed.
**Implementation:** PR-2

## DEC-017: Cookie-Based Refresh Tokens
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Implement HttpOnly cookie flow for refresh tokens. Cookie attributes: httpOnly, secure (production), sameSite=lax, path-scoped.
**Rationale:** Prevents XSS attacks from stealing refresh tokens. Industry best practice.
**Implementation:** PR-3 (feat(auth): complete refresh token session flow)

## DEC-018: Server-Authoritative Scoring
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Simplified scoring formula to 100 base + 20 first-attempt bonus. Removed client-side timeTaken dependency.
**Rationale:** Matches specification. Prevents client-side score manipulation.
**Implementation:** PR-4 (perf(game): improve scoring correctness and leaderboard performance)

## DEC-019: Leaderboard N+1 Fix
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Batch user lookup for leaderboard instead of per-row query.
**Rationale:** O(1) database queries vs O(n). Critical for performance at scale.
**Implementation:** PR-4

## DEC-020: Session Cleanup Fix
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Use TypeORM LessThan() operator for proper time-based session cleanup.
**Rationale:** Original implementation was incorrect (compared Date to IsNull).
**Implementation:** PR-4

## DEC-021: Test Quality Improvement
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Replace placeholder tests with meaningful unit tests for health controller and worker module.
**Rationale:** Placeholder tests provide false confidence. Meaningful tests catch regressions.
**Implementation:** PR-5 (test: replace placeholder tests with production-grade coverage)
