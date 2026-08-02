# Modules

## NestJS Module Map

The API server is organized into domain-aligned NestJS modules. Each module follows a consistent internal structure.

## Module Structure

```
<module>/
├── application/          # Use cases, commands, queries
│   ├── commands/         # Write operations
│   ├── queries/          # Read operations
│   ├── services/         # Application services
│   └── ports/            # Interfaces for external systems
├── domain/               # Business rules
│   ├── entities/         # Domain entities
│   ├── value-objects/    # Immutable value types
│   ├── policies/         # Business rules/policies
│   ├── events/           # Domain events
│   └── errors/           # Domain-specific errors
├── infrastructure/       # External implementations
│   ├── persistence/      # TypeORM repositories
│   ├── queue/            # BullMQ producers
│   └── integrations/     # External service adapters
├── presentation/         # HTTP layer
│   ├── controllers/      # Route handlers
│   ├── dto/              # Request/response DTOs
│   └── presenters/       # Response transformers
└── <module>.module.ts    # Module definition
```

## Module Inventory

### auth

| Aspect | Detail |
|--------|--------|
| Purpose | Registration, login, token management, verification, password reset |
| Key Entities | User, EmailVerificationToken, PasswordResetToken |
| Dependencies | users, sessions |
| Guards | JwtAuthGuard (inbound), OptionalAuthGuard |
| Public Endpoints | register, login, verify, forgot-password, reset-password |
| Protected Endpoints | refresh, logout, change-password |

### users

| Aspect | Detail |
|--------|--------|
| Purpose | User profiles, display settings, account management |
| Key Entities | User, UserProfile |
| Dependencies | None (core module) |
| Public Endpoints | None |
| Protected Endpoints | get-profile, update-profile, update-display-name |

### sessions

| Aspect | Detail |
|--------|--------|
| Purpose | Session management, device tracking, revocation |
| Key Entities | Session |
| Dependencies | None (core module) |
| Public Endpoints | None |
| Protected Endpoints | list-sessions, revoke-session, revoke-all-sessions |

### challenges

| Aspect | Detail |
|--------|--------|
| Purpose | Challenge content, categories, tags, lifecycle |
| Key Entities | Challenge, ChallengeRevision, ChallengeOption, ChallengeCorrectedCode, Category, Tag |
| Dependencies | None (core module) |
| Public Endpoints | today's-challenge, challenge-detail, categories, tags |
| Admin Endpoints | CRUD, lifecycle transitions, schedule |

### attempts

| Aspect | Detail |
|--------|--------|
| Purpose | Challenge submission, scoring, streak computation |
| Key Entities | Attempt, Streak |
| Dependencies | challenges, badges |
| Public Endpoints | submit-attempt (guest + authenticated) |
| Protected Endpoints | attempt-history |

### leaderboards

| Aspect | Detail |
|--------|--------|
| Purpose | Ranking queries, tie-break logic |
| Key Entities | None (query-only, reads Attempt + Streak) |
| Dependencies | attempts, users |
| Public Endpoints | daily, weekly, all-time, longest-streak |

### badges

| Aspect | Detail |
|--------|--------|
| Purpose | Badge definitions, idempotent awarding |
| Key Entities | Badge, UserBadge |
| Dependencies | None |
| Internal Endpoints | award-badges (called from attempts) |
| Public Endpoints | badge-definitions, user-badges |

### reports

| Aspect | Detail |
|--------|--------|
| Purpose | User reports, moderation workflow |
| Key Entities | Report |
| Dependencies | challenges, users |
| Protected Endpoints | create-report |
| Admin Endpoints | list-reports, resolve-report, dismiss-report |

### notifications

| Aspect | Detail |
|--------|--------|
| Purpose | Non-critical user notifications |
| Key Entities | Notification |
| Dependencies | None |
| Internal Endpoints | create-notification (called from badges, admin) |
| Protected Endpoints | list-notifications, mark-read |

### audit

| Aspect | Detail |
|--------|--------|
| Purpose | Append-only audit log for privileged actions |
| Key Entities | AuditLog |
| Dependencies | None |
| Admin Endpoints | query-audit-log |
| Internal: | AuditInterceptor writes to this module |

### admin

| Aspect | Detail |
|--------|--------|
| Purpose | Admin-specific operations, user management |
| Key Entities | None (orchestrates other modules) |
| Dependencies | challenges, users, reports, audit |
| Admin Endpoints | suspend-user, unsuspend-user, manage-roles |

### health

| Aspect | Detail |
|--------|--------|
| Purpose | Liveness and readiness probes |
| Key Entities | None |
| Dependencies | PostgreSQL, Redis (for readiness) |
| Public Endpoints | /health, /health/ready |

## Dependency Graph

```
health ──────────────────────────────────┐
                                         │
auth ──→ users ──→ sessions              │
  │                                      │
  └──→ challenges ──→ attempts ──→ leaderboards
         │              │                 │
         │              └──→ badges       │
         │                              │
         └──→ reports ──→ admin ─────────┘
                   │
                   └──→ audit
                         
notifications (independent, called from various modules)
```

## Module Boundary Rules

1. Modules communicate through their public API (exported services)
2. Direct entity/repository access across modules is forbidden
3. Infrastructure layer of one module must not import from another module's infrastructure
4. Domain layer is shared within a module but not exported to other modules
5. Presentation layer (controllers) never imports from another module's presentation
