# ADR-007: Server-Authoritative Scoring

## Status

Accepted

## Context

A debugging game with leaderboards must prevent score manipulation. The client must never influence scoring calculations. All correctness and scoring logic lives server-side.

## Decision

**All scoring is computed server-side. The client submits only the selected answer. The server validates, scores, and returns the result.**

### Scoring Rules (v1)

```
Correct answer:        100 points
First-attempt correct: +20 bonus
Incorrect answer:       0 points
No time bonus in v1
```

### Flow

1. Client sends: `{ challengeId, selectedOptionId }`
2. Server validates: user exists, challenge is published, no prior scored attempt
3. Server looks up correct option (never sent to client before submission)
4. Server computes score
5. Server persists attempt in transaction
6. Server updates streak
7. Server checks badge eligibility
8. Server returns result (score, correct answer, explanation)

### Guest Play

- Guest submits same payload
- Server computes score locally
- Result returned but NOT stored on leaderboard
- Guest cannot see correct answer before submission
- Optional localStorage persistence (client-side only, untrusted)

### Duplicate Prevention

- Unique constraint: `(userId, challengeId)` on attempt table
- Application-level check before insert
- Idempotent: duplicate request returns existing result

### Concurrency

- Use `SELECT ... FOR UPDATE` or database-level unique constraint
- Two simultaneous submissions: one succeeds, one gets stored result
- No double-scoring possible

## Consequences

+ Score manipulation impossible from client
+ Leaderboard integrity guaranteed
+ Guest play works without auth overhead
+ Idempotent submissions handle network retries
+ Transaction ensures attempt + streak + badge are consistent
- Slightly higher server load per submission (acceptable at v1 scale)
- Must never return correct answer in challenge response before submission

## Follow-up

- Implement in Phase 4 (Attempts/Game)
- Test concurrent submissions with Testcontainers
- Document in `docs/architecture/attempt-and-scoring.md`
