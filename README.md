<p align="center">
  <h1 align="center">🐛 Bug Hunt</h1>
  <p align="center"><strong>A daily code-debugging game for backend and software engineers.</strong></p>
  <p align="center">Can you spot the bug?</p>
</p>

<p align="center">
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white" alt="Node.js"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://nestjs.com"><img src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" alt="NestJS"></a>
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white" alt="Next.js"></a>
  <a href="https://www.postgresql.org"><img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL"></a>
  <a href="https://redis.io"><img src="https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white" alt="Redis"></a>
  <a href="https://pnpm.io"><img src="https://img.shields.io/badge/pnpm-9-F69220?logo=pnpm&logoColor=white" alt="pnpm"></a>
  <a href="https://turbo.build"><img src="https://img.shields.io/badge/Turborepo-2-FF1E56?logo=turborepo&logoColor=white" alt="Turborepo"></a>
  <a href="/LICENSE"><img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License"></a>
</p>

---

## What is Bug Hunt?

One production-style coding problem every day. Find the failure, choose the best fix, and build your debugging streak.

- **Play without signing up** — visitors can attempt challenges immediately
- **Real-world bugs** — missing awaits, race conditions, N+1 queries, SQL NULLs, JWT pitfalls, and more
- **10 categories** — TypeScript, Node.js, NestJS, SQL, Databases, Security, Distributed Systems, Testing, API Design, Performance
- **Three difficulty levels** — Easy, Medium, Hard
- **Score and streak tracking** — authenticated users compete on the leaderboard
- **Badges** — unlock achievements for streaks, perfect weeks, and category mastery

## Architecture

```
┌─────────────────────────────────────────────────┐
│                    Browser                       │
└───────────────────┬─────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────┐
│  Next.js Web App (apps/web)                      │
│  - React 19, Server Components                   │
│  - Generated API client                          │
└───────────────────┬─────────────────────────────┘
                    │
┌───────────────────▼─────────────────────────────┐
│  NestJS Modular Monolith API (apps/api)          │
│  - 18 domain modules                             │
│  - JWT auth with rotation/reuse detection        │
│  - OpenAPI / Swagger docs                        │
│  - Structured logging, health checks             │
└──────┬─────────────────────────┬────────────────┘
       │                         │
┌──────▼──────┐         ┌────────▼───────────────┐
│ PostgreSQL  │         │  Redis / BullMQ         │
│  - TypeORM  │         │  - Background jobs      │
│  - Migrations│        │  - Rate limiting        │
└─────────────┘         └────────┬────────────────┘
                                 │
                        ┌────────▼───────────────┐
                        │  Worker (apps/worker)   │
                        │  - Email dispatch       │
                        │  - Scheduled publish    │
                        │  - Badge awards         │
                        └────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Monorepo** | pnpm workspaces + Turborepo |
| **Frontend** | Next.js 15, React 19, TypeScript |
| **Backend** | NestJS 11, TypeORM, class-validator |
| **Database** | PostgreSQL 16 |
| **Cache / Queue** | Redis 7, BullMQ |
| **Auth** | JWT (access + rotating refresh), bcrypt |
| **API docs** | OpenAPI / Swagger |
| **Observability** | Pino structured logging, health endpoints |
| **Testing** | Vitest (unit + integration), Playwright (E2E) |
| **CI/CD** | GitHub Actions |
| **Containerisation** | Docker, Docker Compose |

## Getting Started

### Prerequisites

- Node.js ≥ 22
- pnpm 9
- Docker & Docker Compose

### Quick Start (Docker)

```bash
git clone https://github.com/henrylee94/bug-hunt.git
cd bug-hunt

# Copy environment file
cp .env.example .env

# Start infrastructure
docker compose up -d

# Install dependencies
pnpm install

# Run migrations and seed data
pnpm db:migrate
pnpm db:seed

# Start development servers
pnpm dev
```

- **Web app:** http://localhost:3000
- **API:** http://localhost:4000
- **Swagger docs:** http://localhost:4000/api/docs
- **Mail viewer:** http://localhost:8025 (MailHog)

### Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Member | `member@bughunt.local` | `password123` |
| Editor | `editor@bughunt.local` | `password123` |
| Admin | `admin@bughunt.local` | `password123` |

> **Note:** These credentials are for local development only. Never reuse in production.

### Quality Commands

```bash
pnpm lint          # ESLint across all packages
pnpm typecheck     # TypeScript strict checks
pnpm test          # Unit + integration tests
pnpm build         # Production build
pnpm format:check  # Prettier formatting check
```

## Project Structure

```
bug-hunt/
├── apps/
│   ├── api/               # NestJS backend API
│   │   └── src/
│   │       ├── auth/          # Authentication & sessions
│   │       ├── users/         # User management
│   │       ├── challenges/    # Challenge CRUD & lifecycle
│   │       ├── attempts/      # Game submissions & idempotency
│   │       ├── scoring/       # Server-authoritative scoring
│   │       ├── streaks/       # Streak computation
│   │       ├── leaderboard/   # Rankings & tie-breaks
│   │       ├── badges/        # Achievement system
│   │       ├── profile/       # User profiles & stats
│   │       ├── reports/       # Content reporting
│   │       ├── audit/         # Audit logging
│   │       ├── admin/         # Admin panel backend
│   │       ├── notifications/ # Notification system
│   │       ├── health/        # Health & readiness checks
│   │       └── rate-limit/    # Rate limiting
│   ├── web/               # Next.js frontend
│   └── worker/            # BullMQ background worker
├── packages/
│   ├── contracts/         # Shared types & constants
│   ├── api-client/        # Generated TypeScript API client
│   ├── ui/                # Shared UI components
│   ├── observability/     # Logging (Pino) & metrics
│   ├── eslint-config/     # Shared ESLint config
│   ├── typescript-config/ # Shared tsconfig presets
│   └── test-kit/          # Testing utilities
├── docs/
│   ├── architecture/      # System design docs
│   ├── adr/               # Architecture Decision Records
│   ├── engineering-standards/ # Coding & security standards
│   └── runbooks/          # Operational runbooks
├── docker-compose.yml     # Local infrastructure
├── turbo.json             # Turborepo task config
└── pnpm-workspace.yaml    # Workspace definition
```

## API Documentation

The full OpenAPI specification is available at **http://localhost:4000/api/docs** when the API is running.

Key API conventions:
- All endpoints under `/api/v1`
- Standardised error envelope with stable error codes
- Cursor-based pagination
- Request IDs on every response
- UTC ISO 8601 timestamps

## Architecture Documentation

- [System Overview](docs/architecture/overview.md)
- [Entity Relationship Diagram](docs/architecture/erd.md)
- [Authentication Flow](docs/architecture/authentication-flow.md)
- [Authorisation Model](docs/architecture/authorisation-model.md)
- [Challenge Lifecycle](docs/architecture/challenge-lifecycle.md)
- [Attempt & Scoring](docs/architecture/attempt-and-scoring.md)
- [Background Jobs](docs/architecture/background-jobs.md)
- [Observability](docs/architecture/observability.md)
- [ADR Index](docs/adr/)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, code style guidelines, and PR process.

## Security

See [SECURITY.md](SECURITY.md) for vulnerability reporting and security policies.

## License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.

---

<p align="center">
  Built with TypeScript, NestJS, and Next.js
</p>
