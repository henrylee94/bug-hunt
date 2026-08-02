# ADR-005: PostgreSQL & TypeORM

## Status

Accepted

## Context

The backend needs a relational database for users, challenges, attempts, sessions, and all structured data. The spec recommends TypeORM. We need migration-driven development with strong constraint enforcement.

## Decision

**PostgreSQL 16 + TypeORM 0.3.x** with migration-first workflow.

### Why PostgreSQL

- JSONB for flexible metadata fields
- Robust constraint system (unique, check, exclusion)
- Materialized views for leaderboard queries (if needed)
- Full-text search for challenge content
- Mature, well-understood, strong community

### Why TypeORM

- Spec recommends it
- Active Record + Data Mapper dual mode
- Built-in migration generation and running
- Good NestJS integration via `@nestjs/typeorm`
- Entity decorator pattern fits NestJS module structure

### Migration Rules

1. All schema changes via generated or hand-written migrations
2. `synchronize: true` ONLY in disposable test databases
3. Migrations must be idempotent where possible
4. Down migrations required for rollback
5. Seed data via separate seed scripts, not migrations

### TypeORM Configuration

```typescript
// Key settings
{
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10),
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  synchronize: false,
  migrationsRun: false, // explicit migration step
  logging: ['error', 'warn', 'migration'],
  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/migrations/*.js'],
}
```

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| PostgreSQL + TypeORM | Spec-aligned, good NestJS integration, migration support | TypeORM can have quirks, less type-safe than Drizzle |
| PostgreSQL + Drizzle | Lightweight, excellent TypeScript types, SQL-like API | Smaller ecosystem, less NestJS integration |
| PostgreSQL + Prisma | Excellent DX, great type safety | Heavy schema file, less control, migration quirks |
| PostgreSQL + Knex | Flexible query builder | No entity pattern, more manual |
| SQLite | Zero setup | No concurrent access, no JSONB, not production-grade |

## Consequences

+ Migration-driven development enforced
+ Strong relational integrity for game data
+ JSONB fields for extensible metadata without schema changes
+ TypeORM entity pattern maps naturally to NestJS modules
+ Repository pattern hides ORM from application layer
- TypeORM 0.3 has some known issues (we document workarounds)
- Entity decorators add boilerplate
- Must be disciplined about repository abstraction layer

## Follow-up

- Create base entity class with id, createdAt, updatedAt
- Set up migration scripts in package.json
- Configure Testcontainers for integration tests with real PostgreSQL
