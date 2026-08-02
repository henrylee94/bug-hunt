# Bug Hunt — Architecture Overview

## System Context

```
┌─────────────────────────────────────────────────┐
│                    Browser                        │
│  ┌───────────────────────────────────────────┐   │
│  │         Next.js Web Application           │   │
│  │   (React, generated API client, UI lib)   │   │
│  └────────────────┬──────────────────────────┘   │
└───────────────────┼──────────────────────────────┘
                    │ HTTPS
┌───────────────────┼──────────────────────────────┐
│                   ▼                               │
│  ┌───────────────────────────────────────────┐   │
│  │       NestJS API (Modular Monolith)       │   │
│  │                                           │   │
│  │  ┌─────┐ ┌──────┐ ┌──────────┐ ┌──────┐ │   │
│  │  │ Auth│ │Chal- │ │ Attempts │ │Admin │ │   │
│  │  │     │ │lenge │ │          │ │      │ │   │
│  │  └──┬──┘ └──┬───┘ └────┬─────┘ └──┬───┘ │   │
│  │     │       │          │           │      │   │
│  │  ┌──┴───────┴──────────┴───────────┴───┐  │   │
│  │  │        Application Layer             │  │   │
│  │  │   (use cases, domain rules, ports)   │  │   │
│  │  └──────────────┬──────────────────────┘  │   │
│  │                 │                          │   │
│  │  ┌──────────────┴──────────────────────┐  │   │
│  │  │      Infrastructure Layer            │  │   │
│  │  │  (TypeORM repos, BullMQ, adapters)   │  │   │
│  │  └──────────────┬──────────────────────┘  │   │
│  └─────────────────┼─────────────────────────┘   │
└────────────────────┼─────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
┌──────────┐ ┌──────────┐ ┌──────────────┐
│PostgreSQL│ │  Redis   │ │ MailHog      │
│  (data)  │ │ (BullMQ) │ │ (dev only)   │
└──────────┘ └──────────┘ └──────────────┘

┌─────────────────────────────────────────┐
│       Worker (BullMQ consumer)          │
│  Shares domain/persistence with API     │
│  Jobs: email, publication, badges       │
└────────────────────┬────────────────────┘
                     │
              Uses same DB + Redis
```

## Container Model

### 1. Web Application (Next.js)

- Server-side rendering for public pages (SEO, fast first paint)
- Client-side navigation for authenticated flows
- Generated TypeScript API client for type-safe API calls
- Design system components from `@bug-hunt/ui`
- Light/dark theme support
- Responsive layout (mobile-first)

### 2. API Server (NestJS)

- Modular monolith with domain-aligned modules
- HTTP/REST with OpenAPI spec
- JWT authentication with rotating refresh tokens
- Role-based access control (MEMBER, EDITOR, ADMIN)
- Rate limiting on sensitive endpoints
- Structured JSON logging with correlation IDs
- Health and readiness endpoints
- Input validation via class-validator + DTOs

### 3. Worker (Node.js)

- BullMQ consumer for background jobs
- Shares TypeORM entities and domain logic with API
- Graceful shutdown (drain in-flight jobs)
- Structured logging with job context
- Separate process from API server

### 4. PostgreSQL

- Primary data store
- All schema changes via migrations
- Referential integrity enforced at database level
- Unique constraints for business rules

### 5. Redis

- BullMQ job queue backend
- v1: no caching (justified only if profiling shows need)

### 6. MailHog (development only)

- Local email capture for verification/reset flows
- Web UI for viewing sent emails
- No real email sending required locally

## Module Map

```
NestJS API Modules:
├── auth/           Registration, login, tokens, verification, reset
├── users/          User profiles, display settings
├── sessions/       Session management, device list, revocation
├── challenges/     Challenge CRUD, lifecycle, categories, tags
├── attempts/       Submission, scoring, streak computation
├── leaderboards/   Ranking queries, tie-break logic
├── badges/         Badge definitions, idempotent awarding
├── reports/        User reports, moderation workflow
├── notifications/  Non-critical user notifications
├── audit/          Append-only audit log
├── admin/          Admin-specific operations, user suspension
└── health/         Liveness and readiness probes
```

## Request Flow

### Authenticated Challenge Attempt

```
1. Browser → POST /api/v1/challenges/{id}/attempt
   Body: { selectedOptionId: "opt_123" }
   Header: Authorization: Bearer <access_token>

2. API Gateway (NestJS)
   → JwtAuthGuard validates token
   → RateLimitInterceptor checks limits
   → RequestIdInterceptor assigns correlation ID

3. Controller
   → Validate DTO (challengeId format, selectedOptionId format)
   → Call AttemptApplicationService.submit()

4. Application Layer
   → Verify user exists (UserRepository)
   → Verify challenge is PUBLISHED (ChallengeRepository)
   → Check no prior scored attempt (AttemptRepository)
   → Begin transaction
   → Load correct option (ChallengeOptionRepository)
   → Compute score
   → Persist attempt (AttemptRepository)
   → Update streak (StreakService)
   → Check badge eligibility (BadgeService)
   → Commit transaction

5. Presenter
   → Transform domain result to API response
   → Return: { score, correctOptionId, explanation, correctedCode, takeaway }

6. Background (async)
   → BullMQ: badge-award job if new badge earned
   → BullMQ: notification job (non-critical)
```

### Guest Challenge Attempt

```
1-2. Same as above (no auth token → OptionalAuthGuard passes null user)
3-4. Application layer skips: user verification, streak, leaderboard, badge
5. Result returned but not persisted to database
6. Client optionally stores in localStorage (untrusted)
```

## Deployment Model (v1)

```
Development:
  docker compose up
  → PostgreSQL (container)
  → Redis (container)
  → MailHog (container)
  → API (pnpm dev)
  → Web (pnpm dev)
  → Worker (pnpm dev)

Production (future):
  Docker Compose or single VM
  → PostgreSQL (managed or container)
  → Redis (managed or container)
  → API + Worker (containers)
  → Web (static export or container)
  → Reverse proxy (nginx or Caddy)
```

## Key Architectural Decisions Summary

| Decision | Choice | ADR |
|----------|--------|-----|
| Monorepo tool | Turborepo + pnpm | ADR-001 |
| Architecture | NestJS modular monolith | ADR-002 |
| Auth | JWT access + rotating refresh + server session | ADR-003 |
| API contract | OpenAPI + generated client | ADR-004 |
| Database | PostgreSQL + TypeORM | ADR-005 |
| Background jobs | BullMQ + Redis | ADR-006 |
| Scoring | Server-authoritative | ADR-007 |
| AI policy | AI drafts, human owns, same gates | ADR-008 |
| Releases | Changesets + manual approval | ADR-009 |
| Observability | Structured JSON + Prometheus metrics | ADR-010 |
