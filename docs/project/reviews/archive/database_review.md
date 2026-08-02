# Database Review — Bug Hunt

**Reviewer:** Principal Engineer (Automated)
**Date:** 2026-08-02
**Scope:** All 16 TypeORM entities, schema design, relationships, indexes, constraints, naming, migrations, TypeORM usage
**Spec:** BUG_HUNT_HERMES_PROJECT_SPEC.md

---

## Score: 6/10

The entity design covers all spec-required domain objects with consistent naming conventions and reasonable column types. Indexes are placed on foreign keys and frequently queried columns. However, there are no migrations, several missing indexes for query patterns, a bug in the session cleanup query, missing NOT NULL constraints, and the `LeaderboardEntry` entity is unused dead code.

---

## Findings

### Finding 1: No Migration Files Exist

- **Severity:** Critical
- **Evidence:** `apps/api/src/database/data-source.ts` line 11: `migrations: ['src/database/migrations/*.ts']` — directory doesn't exist. `find ... -path '*/migrations/*'` returns empty. `docker/postgres/init.sql` only creates extensions (`uuid-ossp`, `pgcrypto`).
- **Reason:** The spec requires "migration-driven" schema changes (§3.8). Without migrations, there's no version-controlled schema history, no rollback capability, and no way to deploy to a fresh database. TypeORM's `synchronize: false` (correctly set) means the schema won't auto-create either — the app will fail on startup with missing tables.
- **Recommendation:** Generate initial migrations: `npx typeorm migration:generate src/database/migrations/InitialSchema -d src/database/data-source.ts`. This will create all 16 tables from the entities.

### Finding 2: Bug in Session Cleanup Query

- **Severity:** High
- **Evidence:** `apps/api/src/sessions/sessions.service.ts` lines 97-102:
  ```typescript
  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepo.delete({
      expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
    });
    return result.affected ?? 0;
  }
  ```
- **Reason:** The `where` clause passes `new Date()` as a value for `expiresAt`, but TypeORM's `delete` with an object treats it as `equals`. This will delete sessions where `expiresAt` equals the current millisecond — essentially nothing. It should use `LessThan(new Date())` to delete expired sessions. The `as unknown as ReturnType<typeof IsNull>` cast hides the type error.
- **Recommendation:** Fix to:
  ```typescript
  import { LessThan } from 'typeorm';
  async cleanupExpired(): Promise<number> {
    const result = await this.sessionRepo.delete({
      expiresAt: LessThan(new Date()),
      revokedAt: IsNull(),
    });
    return result.affected ?? 0;
  }
  ```

### Finding 3: Missing Composite Index on Attempts for Leaderboard Queries

- **Severity:** High
- **Evidence:** `apps/api/src/attempts/entities/attempt.entity.ts` has these indexes:
  - `@Index(['userId', 'challengeId'], { unique: true, where: '"user_id" IS NOT NULL' })` — partial unique
  - `@Index(['userId', 'challengeId'])` — duplicate of above without partial
  - `@Index(['challengeId', 'createdAt'])` — for challenge attempt listing
- But leaderboard queries (`apps/api/src/leaderboard/leaderboard.service.ts` lines 79-105) aggregate `WHERE user_id IS NOT NULL AND is_guest = false GROUP BY user_id ORDER BY SUM(score) DESC`. No index covers `(user_id, is_guest, score)`.
- **Reason:** Without a covering index, leaderboard queries will full-scan the attempts table. As the table grows, this becomes a performance bottleneck.
- **Recommendation:** Add `@Index(['userId', 'score'])` or a partial index `@Index(['userId'], { where: '"is_guest" = false' })` with score included.

### Finding 4: Duplicate Index on Attempts

- **Severity:** Medium
- **Evidence:** `apps/api/src/attempts/entities/attempt.entity.ts`:
  - Line 15: `@Index(['userId', 'challengeId'], { unique: true, where: '"user_id" IS NOT NULL' })`
  - Line 16: `@Index(['userId', 'challengeId'])` — non-unique version
- **Reason:** The non-unique index on `(userId, challengeId)` is redundant because the unique partial index already covers this column combination for non-null user IDs. The non-unique index only adds coverage for null user_id (guests), but there's also a separate `isGuest` field. Two indexes on the same columns waste write performance and storage.
- **Recommendation:** Remove the non-unique `@Index(['userId', 'challengeId'])` and keep only the unique partial index.

### Finding 5: Challenge Entity Uses String Column for Difficulty/State Instead of Enum

- **Severity:** Medium
- **Evidence:**
  - `apps/api/src/challenges/entities/challenge.entity.ts` line 36: `@Column({ type: 'varchar', length: 50, default: 'EASY' }) difficulty!: Difficulty;`
  - Line 38: `@Column({ type: 'varchar', length: 50, default: 'DRAFT' }) state!: ChallengeState;`
  - `apps/api/src/users/entities/user.entity.ts` line 29: `@Column({ type: 'varchar', length: 20, default: 'MEMBER' }) role!: Role;`
- **Reason:** Using `varchar` instead of PostgreSQL `enum` or a check constraint means the database doesn't enforce valid values. Invalid states like `difficulty = 'IMPOSSIBLE'` can be inserted directly. The TypeScript types provide compile-time safety but not runtime database safety.
- **Recommendation:** Add CHECK constraints via migration: `ALTER TABLE challenges ADD CONSTRAINT chk_difficulty CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD'))`. Or use TypeORM's `enum` type if targeting PostgreSQL enums.

### Finding 6: User Entity Denormalizes Profile Fields

- **Severity:** Medium
- **Evidence:** `apps/api/src/users/entities/user.entity.ts` lines 33-43:
  ```typescript
  @Column({ type: 'varchar', length: 50, name: 'display_name' })
  displayName!: string;
  @Column({ type: 'text', nullable: true })
  bio!: string | null;
  @Column({ type: 'varchar', length: 512, nullable: true, name: 'avatar_url' })
  avatarUrl!: string | null;
  @Column({ type: 'boolean', default: true, name: 'is_public' })
  isPublic!: boolean;
  ```
  Comment on line 32: `// Profile fields (denormalized for simplicity in Phase 2)`
- **Reason:** The spec defines a separate Profile concept (§4.4) with display name, bio, avatar, and public/private toggle. Denormalizing into the User entity couples authentication concerns with profile concerns. The `ProfileService` reads directly from `User` entities rather than a separate `Profile` entity.
- **Recommendation:** This is acceptable for V1 simplicity but should be documented as a deliberate trade-off. If profiles grow more complex (settings, preferences, social links), extract to a separate `profiles` table.

### Finding 7: `LeaderboardEntry` Entity Is Unused Dead Code

- **Severity:** Medium
- **Evidence:** `apps/api/src/leaderboard/entities/leaderboard-entry.entity.ts` defines a full entity with `period`, `totalScore`, `challengesCompleted`, `correctAnswers`, `rank` columns and indexes. But `apps/api/src/leaderboard/leaderboard.service.ts` never injects or queries this entity — it aggregates from `attempts` directly.
- **Reason:** The entity exists but no service uses it. No migration creates its table. It was designed for a materialized leaderboard but never implemented.
- **Recommendation:** Either implement the materialized leaderboard (background job that populates this table) or remove the entity to reduce dead code.

### Finding 8: Missing NOT NULL on Attempt `selectedOptionId`

- **Severity:** Medium
- **Evidence:** `apps/api/src/attempts/entities/attempt.entity.ts` line 29:
  ```typescript
  @Column({ type: 'uuid', name: 'selected_option_id' })
  selectedOptionId!: string;
  ```
  But `apps/api/src/attempts/attempts.service.ts` line 70: `selectedOptionId: ''` — creates attempts with empty string.
- **Reason:** The column is NOT NULL but accepts empty strings. When creating an attempt (before answer submission), `selectedOptionId` is set to `''`. This is semantically wrong — it should be nullable until the user submits. The empty string also breaks foreign key integrity if a FK constraint is added later.
- **Recommendation:** Make `selectedOptionId` nullable (`nullable: true`), set it to `null` on creation, and require it on submission.

### Finding 9: Missing Index on Notifications for User Listing

- **Severity:** Medium
- **Evidence:** `apps/api/src/notifications/entities/notification.entity.ts` line 13: `@Index(['userId', 'read'])`. This is good for filtering unread notifications. But the listing query (`apps/api/src/notifications/notifications.service.ts` line 57) orders by `created_at DESC` — the index doesn't include `createdAt`.
- **Reason:** For users with many notifications, the query must sort without index support on `createdAt`.
- **Recommendation:** Change to `@Index(['userId', 'read', 'createdAt'])` or add a separate index.

### Finding 10: Missing Index on Audit Logs for Date Range Queries

- **Severity:** Medium
- **Evidence:** `apps/api/src/audit/entities/audit-log.entity.ts` has:
  - `@Index(['entityType', 'entityId'])`
  - `@Index(['actorId', 'createdAt'])`
- But `apps/api/src/audit/audit.service.ts` line 88: `orderBy('al.created_at', 'DESC')` — queries always sort by `created_at`. No index covers `(created_at)` alone or with common filter combinations.
- **Reason:** Audit log queries with date range filters (`from`, `to`) will require sorting without index support. For a write-heavy append-only table that grows indefinitely, this becomes a bottleneck.
- **Recommendation:** Add `@Index(['createdAt'])` for date-range queries and consider partitioning the table by month for production.

### Finding 11: ChallengeTag Entity Has Awkward Index Placement

- **Severity:** Low
- **Evidence:** `apps/api/src/challenges/entities/challenge-tag.entity.ts`:
  ```typescript
  @Index()
  @JoinColumn({ name: 'challenge_id' })
  @ManyToOne(() => Challenge, { onDelete: 'CASCADE' })
  challenge!: Challenge;
  
  challengeId!: string;
  
  @Index()
  @JoinColumn({ name: 'tag_id' })
  @ManyToOne(() => Tag, { onDelete: 'CASCADE' })
  tag!: Tag;
  ```
  The `@Index()` decorator is placed on the relation property, not the column. TypeORM may not create the index correctly this way.
- **Reason:** TypeORM's `@Index()` on a relation property may not produce the expected column-level index. The composite unique index `@Index(['challengeId', 'tagId'], { unique: true })` on line 13 covers the use case, but the individual `@Index()` decorators may be redundant or ineffective.
- **Recommendation:** Remove the individual `@Index()` decorators since the composite unique index already covers lookups by either column.

### Finding 12: Good Use of UUID Primary Keys

- **Severity:** Info
- **Evidence:** All 16 entities use `@PrimaryGeneratedColumn('uuid')` for primary keys.
- **Reason:** UUIDs are appropriate for a web application — they're safe for client-side generation, don't leak sequential information, and work well with distributed systems. PostgreSQL's native UUID type is efficient for storage and indexing.
- **Recommendation:** None needed.

### Finding 13: Good Foreign Key Cascade Strategy

- **Severity:** Info
- **Evidence:**
  - Sessions → User: `onDelete: 'CASCADE'` (delete sessions when user is deleted)
  - ChallengeRevisions → Challenge: `onDelete: 'CASCADE'` (delete revisions when challenge is deleted)
  - Attempts → User: `onDelete: 'SET NULL'` (preserve attempts when user is deleted)
  - Challenges → User (author): `onDelete: 'SET NULL'` (preserve challenges when author is deleted)
- **Reason:** The cascade strategy is well-thought-out. User-facing data (attempts, challenges) is preserved with SET NULL, while user-owned data (sessions) cascades. This is a positive finding.
- **Recommendation:** None needed.

### Finding 14: Streak Entity Uses `date` Type for `lastAttemptDate`

- **Severity:** Low
- **Evidence:** `apps/api/src/streaks/entities/streak.entity.ts` line 27:
  ```typescript
  @Column({ type: 'date', nullable: true, name: 'last_attempt_date' })
  lastAttemptDate!: string | null;
  ```
  TypeScript type is `string` but the service (`streaks.service.ts` line 67) handles both string and Date:
  ```typescript
  const lastDateStr = typeof lastDate === 'string' ? lastDate : this.toDateStr(new Date(lastDate));
  ```
- **Reason:** PostgreSQL `date` type returns a string in some drivers and a Date in others. The service defensively handles both, which is good but indicates driver inconsistency. The `string` type annotation is correct for `pg` driver's `date` type.
- **Recommendation:** This is acceptable but could use a TypeORM transformer for consistency.

---

## Summary

The entity design covers all spec-required domain objects with 16 entities, reasonable column types, and UUID primary keys. The cascade strategy is well-thought-out. The critical gaps are: no migrations (the app literally can't create its schema), a broken session cleanup query, missing composite indexes for performance-critical queries, and string-typed columns that don't enforce valid values at the database level. The unused `LeaderboardEntry` entity and duplicate attempt indexes are cleanup items.

## Recommendations (Prioritized)

1. **Generate initial migrations** — without these, the schema doesn't exist
2. **Fix `cleanupExpired` query** — broken type cast, wrong operator
3. **Add CHECK constraints** for difficulty, state, and role columns
4. **Add composite index** on attempts for leaderboard queries `(userId, is_guest, score)`
5. **Remove duplicate index** on attempts `['userId', 'challengeId']`
6. **Make `selectedOptionId` nullable** — empty string is semantically wrong
7. **Implement materialized leaderboard** or remove unused `LeaderboardEntry` entity
8. **Add covering index** on notifications `(userId, read, createdAt)`
9. **Add `createdAt` index** on audit logs for date-range queries
10. **Clean up ChallengeTag** individual `@Index()` decorators
