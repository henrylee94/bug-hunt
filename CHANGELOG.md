# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-08-02

### Added

- **Authentication**
  - JWT access tokens with configurable expiry
  - HttpOnly cookie refresh tokens with rotation
  - Family-based reuse detection for refresh tokens
  - SHA-256 hashing for stored tokens
  - bcrypt password hashing

- **Authorization**
  - Role-based access control (Admin, Editor, Member)
  - `RolesGuard` with `@Roles()` decorator
  - Endpoint-level enforcement

- **Challenge System**
  - Challenge CRUD with validation
  - 7-state lifecycle (Draft → In Review → Published → etc.)
  - State machine with explicit transition validation
  - 10 categories, 3 difficulty levels
  - Category and tag management

- **Attempt & Scoring**
  - Transactional attempt submission
  - Idempotency for duplicate submissions
  - Server-authoritative scoring (100 base + 20 first-attempt)
  - Streak tracking and computation

- **Leaderboard & Gamification**
  - Real-time leaderboard with tie-breaks
  - Badge system with achievement categories
  - User profiles with statistics

- **Infrastructure**
  - PostgreSQL 16 with TypeORM
  - Redis 7 with BullMQ for background jobs
  - Docker Compose for local development
  - GitHub Actions CI/CD pipeline

- **Engineering**
  - 10 Architecture Decision Records
  - 12 architecture documentation files
  - CONTRIBUTING guide
  - SECURITY policy
  - 47 unit tests

### Security

- RolesGuard on all admin endpoints
- JWT secrets required via getOrThrow()
- Public endpoints only expose published challenges
- Rate limiting on authentication endpoints
- Helmet security headers
- Strict DTO validation

## [0.1.0] - 2026-08-01

### Added

- Initial project scaffolding
- Monorepo setup with pnpm + Turborepo
- Basic NestJS and Next.js apps
