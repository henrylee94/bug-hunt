# Attempt & Scoring

## Attempt Flow

### Authenticated Attempt

```
POST /api/v1/challenges/{challengeId}/attempt
Body: { selectedOptionId }
Auth: Bearer <access_token>

1. JwtAuthGuard → userId resolved
2. Rate limit: 1/min per user per challenge
3. ApplicationService.submit(userId, challengeId, selectedOptionId)

Inside transaction:
  a. Verify challenge exists and state = PUBLISHED
  b. Verify selectedOptionId belongs to challenge's current revision
  c. Check no prior scored attempt for (userId, challengeId) → unique constraint
  d. Load correct option from revision
  e. Compute score:
     - Correct answer: 100 points
     - First attempt correct: +20 bonus
     - Incorrect: 0 points
  f. Persist Attempt (userId, challengeId, selectedOptionId, isCorrect, score)
  g. Update Streak (recompute from attempts if needed)
  h. Check badge eligibility
  i. Award new badges (idempotent)
  j. Audit log: ATTEMPT_SUBMITTED
  k. Commit transaction

4. Return: { score, correctOptionId, explanation, correctedCode, takeaway, newlyAwardedBadges }
```

### Guest Attempt

```
POST /api/v1/challenges/{challengeId}/attempt
Body: { selectedOptionId }
Auth: None (OptionalAuthGuard → user = null)

1. Rate limit: 1/min per IP per challenge
2. ApplicationService.submitGuest(challengeId, selectedOptionId, ipFingerprint)

Same scoring logic, but:
- No userId on attempt (isGuest: true)
- No streak update
- No badge awarding
- No leaderboard entry
- Result returned to client only (not persisted for scoring)
- Client may store in localStorage (untrusted)
```

## Scoring Rules

| Condition | Points |
|-----------|--------|
| Correct answer | 100 |
| First-attempt correct bonus | +20 |
| Incorrect answer | 0 |
| Time bonus | Not in v1 |

## Streak Calculation

```
Streak = consecutive platform-calendar days (UTC) with at least one correct attempt

Algorithm:
1. Load all correct attempts for user, ordered by createdAt DESC
2. Extract unique dates (UTC)
3. Starting from today, count backwards:
   - If today has a correct attempt → count = 1
   - If yesterday has a correct attempt → count = 2
   - Continue until gap found
4. Current streak = count
5. Longest streak = max of all historical streaks
```

- Streak is based on UTC dates (not browser timezone)
- Streak breaks when a day is missed (no correct attempt in UTC day)
- Streak is a materialized cache — recomputable from ATTEMPT records
- Updated transactionally after each attempt

## Idempotency

- Duplicate submission (same userId + challengeId) returns the stored result
- No double-scoring possible (unique constraint + application check)
- Duplicate identical request: same score, same result, no side effects
- Changed answer after completion: rejected with `CHALLENGE_ALREADY_ATTEMPTED`

## Leaderboard Scoring

### Daily Leaderboard

```sql
SELECT userId, SUM(score) as totalScore, COUNT(*) as correctCount
FROM attempt
WHERE createdAt >= :dayStart AND createdAt < :dayEnd AND isCorrect = true
GROUP BY userId
ORDER BY totalScore DESC, correctCount DESC, MIN(createdAt) ASC
```

### Tie-Break Order

1. Higher score
2. More correct answers
3. Earlier final qualifying submission timestamp

### Leaderboard Invariants

- Scores are never client-submitted (server-authoritative)
- Leaderboard is recomputable from attempt records
- Cache is never the source of truth
- Deterministic: same data → same leaderboard

## Concurrency Handling

```
Two simultaneous submissions for same user/challenge:

Thread A: BEGIN → check no prior attempt → INSERT attempt
Thread B: BEGIN → check no prior attempt → INSERT attempt (BLOCKS on unique constraint)

Result: One succeeds, one gets constraint violation → returns stored attempt
No double-scoring possible.
```

## Query Patterns

| Query | Pattern | Index |
|-------|---------|-------|
| Today's challenge | `WHERE publishedAt = today` | `idx_challenge_published_at` |
| User's attempts | `WHERE userId = ?` | `idx_attempt_user_challenge` |
| Challenge attempts | `WHERE challengeId = ?` | `idx_attempt_challenge_created` |
| Daily leaderboard | `GROUP BY userId WHERE date range` | Composite on date + userId |
| Streak computation | `WHERE userId = ? ORDER BY createdAt DESC` | `idx_attempt_user_challenge` |

## Future Optimization (Not v1)

- Materialized view for leaderboard (refresh after each attempt window)
- Redis cache for hot leaderboard queries (if profiling shows need)
- Summary table for category-level stats
