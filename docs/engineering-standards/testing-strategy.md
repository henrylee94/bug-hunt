# Testing Strategy

Supplements §15 of the project spec. Addresses review findings from Phase 0.

## Coverage Thresholds

| Layer | Minimum Coverage | Enforcement |
|-------|-----------------|-------------|
| Domain/policy | 90% line, 80% branch | CI gate |
| Application service | 80% line, 70% branch | CI gate |
| Infrastructure | 70% line (mocked externally) | CI gate |
| Controllers | 100% endpoint coverage (1 happy + 1 error per route) | CI gate |

Coverage enforced via `vitest --coverage` with `c8` provider. CI fails below threshold.

## Test Infrastructure

### Testcontainers (per test suite)

| Service | Container | Purpose |
|---------|-----------|---------|
| PostgreSQL | `postgres:16-alpine` | Integration + API tests |
| Redis | `redis:7-alpine` | Worker + BullMQ tests |

Both start per-suite, not per-test. Shared across tests within a suite.

### Fixture Strategy

**`packages/test-kit/` contents:**

```
test-kit/
├── src/
│   ├── database.ts          # createTestDatabase(), truncateAll(), runMigrations()
│   ├── factories.ts         # createUser(), createChallenge(), createAttempt()
│   ├── seeds.ts             # seedFullScenario() for E2E
│   ├── redis.ts             # createTestRedis(), flushAll()
│   ├── http.ts              # createTestApp(), authenticatedRequest()
│   ├── assertions.ts        # custom matchers (toHaveErrorCode, etc.)
│   └── types.ts             # shared test types
├── package.json
└── tsconfig.json
```

### Test Isolation

- **Unit tests:** No DB. Pure function testing.
- **Integration tests:** Each test file gets fresh DB via `beforeAll` migration + `afterAll` truncate. Within a file, tests share the DB (state accumulates).
- **API tests:** Each test gets a clean DB via `beforeEach` truncate (slower but safer).
- **E2E tests:** Single seed before suite. Tests run in order (dependency chain: register → login → play → profile).

### Truncation Order (respect FKs)

```typescript
const TRUNCATE_ORDER = [
  'audit_log', 'outbox_event', 'notification', 'report',
  'user_badge', 'badge', 'attempt', 'streak',
  'challenge_tag', 'challenge_option', 'challenge_corrected_code',
  'challenge_revision', 'challenge', 'category', 'tag',
  'session', 'password_reset_token', 'email_verification_token',
  'user_profile', 'user_role', 'role', 'permission', 'user'
];
```

## Missing Test Scenarios (from review)

### Guest → Authenticated Migration

```typescript
test('guest attempt is NOT counted after registration', async () => {
  // 1. Guest plays challenge (no auth)
  const guestResult = await api.attempt(challengeId, optionId);
  expect(guestResult.score).toBe(100); // correct

  // 2. Guest registers
  const user = await api.register({ email, password, displayName });

  // 3. Verify: user has 0 attempts, 0 streak
  const profile = await api.getProfile(user.id);
  expect(profile.attempted).toBe(0);
  expect(profile.correct).toBe(0);
});
```

### Timezone Boundary Tests

```typescript
test('streak counts attempts in UTC day correctly', async () => {
  // Attempt at 23:59 UTC on Day 1
  mockClock.set('2026-08-01T23:59:59Z');
  await api.attempt(challengeId1, correctOption);
  let streak = await api.getStreak(userId);
  expect(streak.current).toBe(1);

  // Attempt at 00:01 UTC on Day 2
  mockClock.set('2026-08-02T00:01:00Z');
  await api.attempt(challengeId2, correctOption);
  streak = await api.getStreak(userId);
  expect(streak.current).toBe(2); // consecutive days
});

test('streak breaks on missed day', async () => {
  // Day 1: correct attempt
  mockClock.set('2026-08-01T12:00:00Z');
  await api.attempt(challengeId1, correctOption);

  // Day 2: no attempt
  mockClock.set('2026-08-02T12:00:00Z');
  // (no attempt)

  // Day 3: correct attempt
  mockClock.set('2026-08-03T12:00:00Z');
  await api.attempt(challengeId2, correctOption);
  const streak = await api.getStreak(userId);
  expect(streak.current).toBe(1); // reset
});
```

### Badge Race Condition

```typescript
test('concurrent attempts award badge only once', async () => {
  // User at 9 correct answers, one more triggers TEN_CORRECT badge
  const promises = Array.from({ length: 5 }, (_, i) =>
    api.attempt(nextChallengeIds[i], correctOptionIds[i])
  );
  await Promise.all(promises);

  const badges = await api.getUserBadges(userId);
  const tenCorrect = badges.filter(b => b.type === 'TEN_CORRECT');
  expect(tenCorrect).toHaveLength(1); // idempotent
});
```

### Report State Machine

```typescript
test('report lifecycle transitions', async () => {
  const report = await api.createReport({ challengeId, type: 'INACCURATE_ANSWER' });
  expect(report.status).toBe('OPEN');

  await admin.reviewReport(report.id, 'IN_REVIEW');
  expect(report.status).toBe('IN_REVIEW');

  await admin.resolveReport(report.id);
  expect(report.status).toBe('RESOLVED');
});

test('dismissed report cannot be re-opened', async () => {
  const report = await api.createReport({ challengeId, type: 'OTHER' });
  await admin.dismissReport(report.id);
  await expect(admin.reviewReport(report.id, 'IN_REVIEW')).rejects.toThrow('INVALID_TRANSITION');
});
```

## Performance Testing

**Tool:** `autocannon` (zero-config HTTP benchmarking)

**Targets (v1 portfolio baseline):**

| Endpoint | P50 Target | P95 Target | Tool |
|----------|-----------|-----------|------|
| GET /health | <10ms | <50ms | autocannon |
| GET /api/v1/challenges/today | <50ms | <200ms | autocannon |
| POST /api/v1/auth/login | <100ms | <300ms | autocannon |
| POST /api/v1/challenges/{id}/attempt | <100ms | <500ms | autocannon |
| GET /api/v1/leaderboard/daily | <50ms | <200ms | autocannon |

**Execution:** Run in Phase 8, after stability. Results documented in `docs/project/PERFORMANCE_BASELINE.md`. No fabricated claims.

## E2E Seed Data

```typescript
const E2E_SEED = {
  users: [
    { email: 'member@bughunt.local', role: 'MEMBER', displayName: 'Test Member' },
    { email: 'editor@bughunt.local', role: 'EDITOR', displayName: 'Test Editor' },
    { email: 'admin@bughunt.local', role: 'ADMIN', displayName: 'Test Admin' },
  ],
  categories: ['TypeScript', 'Node.js', 'NestJS', 'SQL', 'Security'],
  challenges: [
    { state: 'PUBLISHED', difficulty: 'EASY', date: '2026-08-02' },
    { state: 'PUBLISHED', difficulty: 'MEDIUM', date: '2026-08-03' },
    { state: 'SCHEDULED', difficulty: 'HARD', date: '2026-08-04' },
    { state: 'DRAFT', difficulty: 'MEDIUM' },
    { state: 'IN_REVIEW', difficulty: 'EASY' },
  ],
  // Pre-existing attempts for member (streak state)
  attempts: [
    { userId: 'member', challengeIndex: 0, correct: true },
  ],
};
```

Password for all demo accounts: `password123` (dev-only, documented).
