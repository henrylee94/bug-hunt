# Challenge Lifecycle

## State Machine

```
                    ┌──────────────────────────────────┐
                    │                                  │
                    ▼                                  │
  ┌─────────┐   submit   ┌───────────┐   approve   ┌──────────┐
  │  DRAFT  │ ─────────→ │ IN_REVIEW │ ──────────→ │ APPROVED │
  └────┬────┘            └─────┬─────┘             └────┬─────┘
       │                       │                        │
       │   request changes     │   reject               │ schedule
       │ ◄─────────────────────┘                        │
       │                                                ▼
       │                                         ┌───────────┐
       │                                         │ SCHEDULED │
       │                                         └─────┬─────┘
       │                                               │
       │                       unschedule              │ publish (at time)
       │ ◄─────────────────────────────────────────────┤
       │                                               │
       │                                               ▼
       │                                         ┌───────────┐
       │                                         │ PUBLISHED │
       │                                         └─────┬─────┘
       │                                               │
       │                                           archive
       │                                               │
       │                                               ▼
       │                                         ┌──────────┐
       │                                         │ ARCHIVED │
       │                                         └──────────┘
       │                                               │
       │                                    (terminal, no exits)
```

## Transition Rules

| From | To | Trigger | Allowed Roles |
|------|----|---------|---------------|
| DRAFT | IN_REVIEW | submit for review | Owner, ADMIN |
| IN_REVIEW | APPROVED | approve | ADMIN |
| IN_REVIEW | DRAFT | request changes | ADMIN |
| APPROVED | SCHEDULED | schedule | ADMIN |
| APPROVED | IN_REVIEW | un-approve | ADMIN |
| SCHEDULED | PUBLISHED | scheduled time reached | System (Worker) |
| SCHEDULED | APPROVED | unschedule | ADMIN |
| PUBLISHED | ARCHIVED | archive | ADMIN |

## Invalid Transitions

These transitions are **always rejected** with `CHALLENGE_INVALID_TRANSITION`:
- DRAFT → APPROVED (skips review)
- DRAFT → SCHEDULED (not reviewed)
- DRAFT → PUBLISHED (not reviewed)
- IN_REVIEW → PUBLISHED (not scheduled)
- APPROVED → PUBLISHED (not scheduled)
- ARCHIVED → any state (terminal)

## Validation Before Publish

Before a challenge transitions to PUBLISHED, the system validates:

1. **Exactly one correct option** (via partial unique index + app check)
2. **Minimum 2 options** per revision
3. **All options have explanations**
4. **Problem statement is non-empty**
5. **Code is non-empty**
6. **Category is assigned**
7. **Difficulty is set**
8. **Corrected code and takeaway exist**
9. **No other challenge is published on the same date**

## Revision Model

- Each edit to a draft creates a new `ChallengeRevision`
- `Challenge.currentRevisionId` points to the active revision
- Published challenges are immutable — corrections require creating a new revision and re-publishing
- Revision history is preserved for audit purposes

## Publication Schedule

- One published challenge per calendar date (UTC)
- Scheduled time is stored as `challenge.scheduledFor`
- Worker checks for scheduled challenges and publishes at the correct time
- If two challenges are scheduled for the same date, the later one is rejected
- `challenge.publishedAt` is set at publish time, not at scheduling time

## Archiving

- Archived challenges preserve all attempt history
- Archived challenges are not shown in daily/weekly leaderboards
- Archived challenges can be accessed via direct URL (read-only)
- Archiving is irreversible in v1 (no un-archive)
