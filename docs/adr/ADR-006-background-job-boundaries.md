# ADR-006: Background Job Boundaries

## Status

Accepted

## Context

Some operations should not block the request/response cycle: sending emails, scheduled challenge publication, badge awards, and notifications. We need a job queue that is simple, reliable, and bounded.

## Decision

**BullMQ + Redis** for background job processing. Worker runs as a separate process in the same monorepo.

### Job Categories (v1)

| Job | Priority | Retry | Idempotent | Notes |
|-----|----------|-------|------------|-------|
| verification-email | normal | 3x exponential | Yes (by userId) | Send verification link |
| reset-email | normal | 3x exponential | Yes (by userId) | Send password reset link |
| scheduled-publication | normal | 3x exponential | Yes (by challengeId+date) | Publish scheduled challenges |
| badge-award | low | 2x exponential | Yes (by badgeType+userId) | Award badges post-attempt |
| notification | low | 1x | Yes (by notificationId) | Non-critical user notifications |

### What stays synchronous

- Attempt submission and scoring (transactional, must be immediate)
- Authentication flows
- Challenge CRUD operations
- Leaderboard computation (derived data, updated after attempt)

### Worker Architecture

```
Worker Process
  ├── Redis connection (BullMQ)
  ├── TypeORM connection (shared entities)
  ├── Job processors (one per job type)
  └── Graceful shutdown handler
```

### Why not Redis for caching in v1

The spec says "Redis only for justified features." In v1:
- BullMQ needs Redis → Redis is justified for job queue
- Caching: PostgreSQL queries are fast enough for v1 scale
- Leaderboard: query PostgreSQL directly, add Redis cache only if profiling shows need
- Session storage: in PostgreSQL (simpler, one source of truth)

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| BullMQ + Redis | Battle-tested, good retry/visibility, NestJS integration | Requires Redis |
| Agenda (MongoDB-based) | No extra infra | MongoDB dependency, less mature |
| pg-boss (PostgreSQL) | No extra infra, uses existing DB | Less feature-rich than BullMQ |
| In-process (setInterval) | Zero infra | No persistence, no retry, lost on restart |
| Temporal | Powerful workflow engine | Massive overkill for v1 |

## Consequences

+ Reliable email delivery (retry + visibility)
+ Scheduled publication without cron
+ Decoupled badge logic from request path
+ Failed jobs visible in BullMQ dashboard
+ Graceful shutdown drains in-flight jobs
- Redis is an additional dependency (justified by BullMQ requirement)
- Must handle duplicate delivery (idempotent handlers)
- Worker must share domain code with API (careful with imports)

## Follow-up

- Set up BullMQ in Phase 1 foundation
- Implement job processors in Phase 2 (email) and Phase 3 (publication)
- Add job monitoring metrics
