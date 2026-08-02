# Containers

## Container Inventory

### 1. Web Application

| Property | Value |
|----------|-------|
| Technology | Next.js 15 (App Router) |
| Language | TypeScript |
| Runtime | Node.js 22 LTS |
| Port | 3000 |
| Purpose | Public-facing UI, SSR for SEO |
| Deployment | Container or static export |

**Responsibilities:**
- Server-side rendering for public pages (homepage, challenge, leaderboard)
- Client-side navigation for authenticated flows
- Theme management (light/dark)
- Generated API client for type-safe API calls
- Responsive layout (mobile-first)

### 2. API Server

| Property | Value |
|----------|-------|
| Technology | NestJS 11 |
| Language | TypeScript |
| Runtime | Node.js 22 LTS |
| Port | 4000 |
| Purpose | REST API, authentication, business logic |
| Deployment | Container |

**Responsibilities:**
- All HTTP request handling
- Authentication and authorization
- Input validation and transformation
- Business logic execution
- Database access via TypeORM
- OpenAPI spec generation
- Structured logging
- Rate limiting
- Health endpoints

### 3. Worker

| Property | Value |
|----------|-------|
| Technology | BullMQ consumer |
| Language | TypeScript |
| Runtime | Node.js 22 LTS |
| Port | None (internal) |
| Purpose | Background job processing |
| Deployment | Container |

**Responsibilities:**
- Email sending (verification, reset)
- Scheduled challenge publication
- Badge award processing
- Notification delivery
- Graceful shutdown with job drain

### 4. PostgreSQL

| Property | Value |
|----------|-------|
| Version | 16 |
| Port | 5432 |
| Purpose | Primary data store |
| Deployment | Container (dev) or managed (prod) |

**Configuration:**
- UTC timestamps everywhere
- Strict mode (no implicit casting)
- Connection pooling via TypeORM

### 5. Redis

| Property | Value |
|----------|-------|
| Version | 7 |
| Port | 6379 |
| Purpose | BullMQ job queue backend |
| Deployment | Container (dev) or managed (prod) |

**v1 Scope:** Job queue only. No caching (justified only if profiling shows need).

### 6. MailHog (Development Only)

| Property | Value |
|----------|-------|
| Port | 1025 (SMTP), 8025 (Web UI) |
| Purpose | Capture emails locally |
| Deployment | Container, dev profile only |

## Container Communication

```
Browser ──HTTPS──→ Web App (3000)
Browser ──HTTPS──→ API Server (4000)
Web App ──HTTP───→ API Server (4000)  [server-side calls]
Worker  ──TCP────→ PostgreSQL (5432)
Worker  ──TCP────→ Redis (6379)
API     ──TCP────→ PostgreSQL (5432)
API     ──TCP────→ Redis (6379)
API     ──SMTP───→ MailHog (1025)     [dev only]
```

## Resource Limits (Development)

| Container | CPU | Memory | Disk |
|-----------|-----|--------|------|
| PostgreSQL | 1 core | 512MB | 1GB volume |
| Redis | 0.5 core | 256MB | — |
| MailHog | 0.25 core | 128MB | — |

## Health Checks

| Container | Check | Interval | Timeout |
|-----------|-------|----------|---------|
| PostgreSQL | `pg_isready` | 10s | 5s |
| Redis | `redis-cli ping` | 10s | 5s |
| MailHog | HTTP GET `/` | 30s | 10s |
| API | HTTP GET `/health/ready` | 15s | 5s |
| Worker | BullMQ connection status | 15s | 5s |
