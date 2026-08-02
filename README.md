<p align="center">
  <h1 align="center">Bug Hunt</h1>
  <p align="center"><strong>Production-style Backend Engineering Reference Project</strong></p>
  <p align="center">Authentication · RBAC · Session Management · State Machines · Server-Authoritative Scoring</p>
</p>

<p align="center">
  <a href="https://github.com/henrylee94/bug-hunt/actions"><img src="https://github.com/henrylee94/bug-hunt/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="/LICENSE"><img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License"></a>
  <a href="https://github.com/henrylee94/bug-hunt/releases"><img src="https://img.shields.io/badge/release-v1.0.0-blue" alt="Release"></a>
</p>

<p align="center">
  <a href="https://nestjs.com"><img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white" alt="Next.js"></a>
  <a href="https://www.postgresql.org"><img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
  <a href="https://redis.io"><img src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white" alt="Redis"></a>
  <a href="https://docker.com"><img src="https://img.shields.io/badge/Docker-24-2496ED?logo=docker&logoColor=white" alt="Docker"></a>
</p>

---

## Overview

A full-stack TypeScript monorepo demonstrating production-grade backend engineering practices. Built with NestJS, Next.js, PostgreSQL, and Redis — featuring JWT authentication with refresh token rotation, role-based access control, server-authoritative scoring, and a modular architecture with 18 domain modules.

**This project is an engineering reference, not a toy.** Every design decision follows documented ADRs, every endpoint has validation, and every critical path has tests.

## Key Engineering Highlights

| Area | Implementation |
|------|----------------|
| **Authentication** | JWT access tokens + HttpOnly cookie refresh tokens with rotation and family-based reuse detection |
| **Authorization** | RBAC with `RolesGuard`, three roles (Admin, Editor, Member), endpoint-level enforcement |
| **Session Management** | Token families, SHA-256 hashing, reuse detection, automatic revocation |
| **Scoring** | Server-authoritative — client cannot manipulate scores; time bonus computed server-side |
| **Architecture** | 18 NestJS modules, modular monolith, dependency injection, transactional operations |
| **State Machine** | Challenge lifecycle with 7 states and explicit transition validation |
| **API Design** | OpenAPI/Swagger, structured error envelope, cursor pagination, request IDs |
| **Security** | Helmet headers, rate limiting, strict DTO validation, bcrypt password hashing |
| **Testing** | 47 unit tests, Vitest, meaningful assertions with edge case coverage |
| **CI/CD** | GitHub Actions — lint, typecheck, test, build, Docker build |
| **Documentation** | 10 ADRs, 12 architecture docs, CONTRIBUTING guide, engineering standards |

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│                       Browser                            │
└────────────────────────┬─────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────┐
│  Next.js 15 (apps/web)                                   │
│  React 19 · Server Components · Generated API Client     │
└────────────────────────┬─────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────┐
│  NestJS 11 Modular Monolith (apps/api)                   │
│  18 Domain Modules · JWT Auth · RBAC · OpenAPI           │
└───────────┬──────────────────────────────────┬───────────┘
            │                                  │
┌───────────▼──────────┐          ┌────────────▼───────────┐
│  PostgreSQL 16       │          │  Redis 7 / BullMQ      │
│  TypeORM · Migrations│          │  Background Jobs       │
│  UUID PKs · Indexes  │          │  Rate Limiting         │
└──────────────────────┘          └────────────┬───────────┘
                                               │
                                    ┌──────────▼───────────┐
                                    │  Worker (apps/worker)│
                                    │  Email · Scheduling  │
                                    │  Badge Awards        │
                                    └──────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Monorepo** | pnpm workspaces + Turborepo |
| **Frontend** | Next.js 15, React 19, TypeScript 5.7 |
| **Backend** | NestJS 11, TypeORM, class-validator |
| **Database** | PostgreSQL 16, TypeORM migrations |
| **Cache / Queue** | Redis 7, BullMQ |
| **Auth** | JWT (access + rotating refresh), bcrypt, HttpOnly cookies |
| **API Docs** | OpenAPI / Swagger |
| **Observability** | Pino structured logging, health endpoints |
| **Testing** | Vitest (unit) |
| **CI/CD** | GitHub Actions |
| **Containerisation** | Docker, Docker Compose |

## Getting Started

### Prerequisites

- Node.js ≥ 22
- pnpm 9
- Docker & Docker Compose

### Quick Start

```bash
git clone https://github.com/henrylee94/bug-hunt.git
cd bug-hunt
cp .env.example .env
docker compose up -d
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

| Service | URL |
|---------|-----|
| Web App | http://localhost:3000 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/api/docs |
| Mail Viewer | http://localhost:8025 |

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Member | `member@bughunt.local` | `password123` |
| Editor | `editor@bughunt.local` | `password123` |
| Admin | `admin@bughunt.local` | `password123` |

> Credentials are for local development only.

## Quality Commands

```bash
pnpm lint          # ESLint across all packages
pnpm typecheck     # TypeScript strict checks
pnpm test          # Unit tests (47 tests)
pnpm build         # Production build
pnpm format:check  # Prettier formatting
```

## Project Structure

```
bug-hunt/
├── apps/
│   ├── api/               # NestJS backend (18 modules)
│   │   └── src/
│   │       ├── auth/          # JWT auth, refresh tokens, RBAC
│   │       ├── challenges/    # Challenge CRUD, state machine
│   │       ├── attempts/      # Submissions, idempotency
│   │       ├── scoring/       # Server-authoritative scoring
│   │       ├── leaderboard/   # Rankings, tie-breaks
│   │       ├── badges/        # Achievement system
│   │       ├── users/         # User management
│   │       ├── sessions/      # Session lifecycle
│   │       ├── streaks/       # Streak computation
│   │       ├── profile/       # User profiles & stats
│   │       ├── admin/         # Admin endpoints
│   │       ├── audit/         # Audit logging
│   │       ├── reports/       # Content reporting
│   │       ├── notifications/ # Notification system
│   │       ├── health/        # Health & readiness
│   │       └── rate-limit/    # Rate limiting
│   ├── web/               # Next.js 15 frontend
│   └── worker/            # BullMQ background worker
├── packages/
│   ├── contracts/         # Shared types & constants
│   ├── api-client/        # Generated TypeScript API client
│   ├── ui/                # Shared UI components
│   ├── observability/     # Pino logging & metrics
│   ├── eslint-config/     # Shared ESLint rules
│   ├── typescript-config/ # Shared tsconfig presets
│   └── test-kit/          # Testing utilities
├── docs/
│   ├── architecture/      # System design (12 docs)
│   ├── adr/               # Architecture Decision Records (10 ADRs)
│   ├── engineering-standards/ # Testing strategy
│   └── project/           # Project status & reviews
├── .github/
│   ├── workflows/ci.yml   # CI pipeline
│   ├── ISSUE_TEMPLATE/    # Issue templates
│   └── dependabot.yml     # Dependency updates
├── docker-compose.yml     # Local infrastructure
├── turbo.json             # Turborepo config
└── pnpm-workspace.yaml    # Workspace definition
```

## Security

This project implements several security best practices:

- **JWT with refresh token rotation** — HttpOnly cookies, family-based reuse detection
- **RBAC** — Role-based access control with `RolesGuard`
- **Rate limiting** — Global `ThrottlerGuard` with per-endpoint overrides
- **Input validation** — `whitelist: true`, `forbidNonWhitelisted: true` globally
- **Security headers** — Helmet (HSTS, X-Frame-Options, CSP)
- **Password hashing** — bcrypt with configurable rounds
- **Server-authoritative scoring** — No client-side score manipulation

See [SECURITY.md](SECURITY.md) for vulnerability reporting.

## Engineering Practices

### Architecture Decision Records

All significant technical decisions are documented in [`docs/adr/`](docs/adr/):

| ADR | Decision |
|-----|----------|
| [ADR-001](docs/adr/ADR-001-monorepo-tooling.md) | pnpm + Turborepo monorepo |
| [ADR-002](docs/adr/ADR-002-modular-monolith.md) | Modular monolith over microservices |
| [ADR-003](docs/adr/ADR-003-authentication-session-model.md) | JWT + refresh token rotation |
| [ADR-004](docs/adr/ADR-004-openapi-generated-client.md) | OpenAPI-generated TypeScript client |
| [ADR-005](docs/adr/ADR-005-postgresql-and-typeorm.md) | PostgreSQL + TypeORM |
| [ADR-006](docs/adr/ADR-006-background-job-boundaries.md) | BullMQ background jobs |
| [ADR-007](docs/adr/ADR-007-server-authoritative-scoring.md) | Server-authoritative scoring |
| [ADR-008](docs/adr/ADR-008-ai-assisted-development-policy.md) | AI-assisted development policy |
| [ADR-009](docs/adr/ADR-009-changesets-release-model.md) | Changesets release model |
| [ADR-010](docs/adr/ADR-010-observability-baseline.md) | Pino structured logging |

### Documentation

| Document | Location |
|----------|----------|
| System Overview | [`docs/architecture/overview.md`](docs/architecture/overview.md) |
| ERD | [`docs/architecture/erd.md`](docs/architecture/erd.md) |
| Auth Flow | [`docs/architecture/authentication-flow.md`](docs/architecture/authentication-flow.md) |
| Challenge Lifecycle | [`docs/architecture/challenge-lifecycle.md`](docs/architecture/challenge-lifecycle.md) |
| Scoring Model | [`docs/architecture/attempt-and-scoring.md`](docs/architecture/attempt-and-scoring.md) |
| Contributing | [`CONTRIBUTING.md`](CONTRIBUTING.md) |
| Security | [`SECURITY.md`](SECURITY.md) |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, code style guidelines, and PR process.

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.

---

<p align="center">
  Built with TypeScript, NestJS, and Next.js
</p>
