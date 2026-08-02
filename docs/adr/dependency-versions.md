# Bug Hunt — Dependency Versions

Recorded: 2026-08-02

## Runtime

| Dependency | Version | Notes |
|-----------|---------|-------|
| Node.js | 22.x LTS | Active LTS until 2027-04 |
| pnpm | 9.x | Workspace protocol, strict mode |
| Docker | 27.x | Docker Compose v2 |
| PostgreSQL | 16.x | Latest stable |
| Redis | 7.x | BullMQ requirement |

## Monorepo

| Dependency | Version | Purpose |
|-----------|---------|---------|
| Turborepo | 2.x | Build orchestration, caching |
| @changesets/cli | 2.x | Package versioning |
| @changesets/changelog-github | 0.5.x | Changelog generation |

## Backend (apps/api, apps/worker)

| Dependency | Version | Purpose |
|-----------|---------|---------|
| @nestjs/core | 11.x | Framework |
| @nestjs/common | 11.x | Framework utilities |
| @nestjs/jwt | 11.x | JWT token handling |
| @nestjs/passport | 11.x | Auth integration |
| @nestjs/swagger | 8.x | OpenAPI generation |
| @nestjs/typeorm | 11.x | Database ORM integration |
| @nestjs/config | 4.x | Configuration management |
| @nestjs/schedule | 5.x | Cron-based scheduling (backup) |
| @nestjs/throttler | 6.x | Rate limiting |
| typeorm | 0.3.x | ORM |
| pg | 8.x | PostgreSQL driver |
| argon2 | 0.41.x | Password hashing |
| bullmq | 5.x | Job queue |
| ioredis | 5.x | Redis client |
| class-validator | 0.14.x | DTO validation |
| class-transformer | 0.5.x | DTO transformation |
| helmet | 8.x | Security headers |
| compression | 1.7.x | Response compression |
| pino | 9.x | Structured logging |
| pino-http | 10.x | HTTP request logging |

## Frontend (apps/web)

| Dependency | Version | Purpose |
|-----------|---------|---------|
| next | 15.x | React framework |
| react | 19.x | UI library |
| react-dom | 19.x | DOM rendering |
| tailwindcss | 4.x | Utility CSS |
| shadcn/ui | latest | Component primitives |
| @tanstack/react-query | 5.x | Server state management |
| zustand | 5.x | Client state management |
| react-hook-form | 7.x | Form management |
| zod | 3.x | Schema validation |
| next-themes | 0.4.x | Dark/light theme |
| prism-react-renderer | 2.x | Syntax highlighting |
| lucide-react | 0.4x | Icons |
| playwright | 1.48+ | E2E testing |

## Testing

| Dependency | Version | Purpose |
|-----------|---------|---------|
| vitest | 3.x | Unit testing |
| @vitest/coverage-v8 | 3.x | Code coverage |
| testcontainers | 10.x | Integration test infrastructure |
| @playwright/test | 1.48+ | E2E testing |
| axe-core | 4.x | Accessibility testing |
| @axe-core/playwright | 4.x | A11y integration |

## Shared Packages

| Dependency | Version | Purpose |
|-----------|---------|---------|
| openapi-typescript | 7.x | Client type generation |
| openapi-typescript-codegen | 0.29.x | Full client generation |
| eslint | 9.x | Linting |
| prettier | 3.x | Formatting |
| typescript | 5.7+ | Type system |

## CI/CD

| Dependency | Version | Purpose |
|-----------|---------|---------|
| actions/checkout | v4 | Git checkout |
| actions/setup-node | v4 | Node.js setup |
| actions/cache | v4 | Dependency caching |
| github/codeql-action | v3 | Security scanning |

## Version Pinning Strategy

- **Exact pin** (`=`): Node.js, PostgreSQL, Redis (runtime environment)
- **Caret** (`^`): All npm packages (compatible updates)
- **Lock file**: `pnpm-lock.yaml` committed to repo
- **Docker images**: Tagged versions, not `latest`
