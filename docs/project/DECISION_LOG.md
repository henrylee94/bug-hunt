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
**Decision:** Refresh cookie uses SameSite=Lax. Access token in JS closure (not cookie). Origin/Referer validation on refresh endpoint.
**Rationale:** SameSite=Lax chosen over Strict to avoid breaking OAuth redirects. Access token in closure eliminates CSRF on API calls.
**ADR:** ADR-003 (updated)

## DEC-006: Rate Limiting Tiers
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** Per-endpoint rate limits: login 5/min, register 3/hr, reset 3/hr, general API 100/min authenticated / 30/min unauthenticated.
**Rationale:** Prevents brute-force while allowing normal usage. Throttled responses include Retry-After header.
**ADR:** ADR-003 (updated)

## DEC-007: PostgreSQL + TypeORM
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** PostgreSQL 16 with TypeORM 0.3.x. Migration-driven, no synchronize: true.
**Rationale:** SQL for data integrity, TypeORM for TypeScript integration.
**ADR:** ADR-005

## DEC-008: Background Jobs — BullMQ + Redis
**Date:** 2026-08-02
**Status:** Accepted
**Decision:** BullMQ for job queue with Redis backend. Worker app processes jobs. Only email, publication, badges, notifications.
**Rationale:** Lightweight, reliable, sufficient for v1 scale.
**ADR:** ADR-006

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
