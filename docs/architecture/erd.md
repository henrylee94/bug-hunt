# Bug Hunt — Entity Relationship Diagram

## Mermaid ERD

```mermaid
erDiagram
    USER {
        uuid id PK
        string email UK "normalized, unique"
        string passwordHash "argon2id"
        boolean emailVerified
        datetime createdAt
        datetime updatedAt
    }

    USER_PROFILE {
        uuid id PK
        uuid userId FK "unique"
        string displayName
        string bio
        string avatarUrl
        boolean isPublic "default true"
        datetime createdAt
        datetime updatedAt
    }

    SESSION {
        uuid id PK
        uuid userId FK
        string refreshTokenHash "SHA-256"
        uuid familyId "token family"
        string deviceLabel
        string userAgentSummary
        datetime createdAt
        datetime lastUsedAt
        datetime expiresAt
        datetime revokedAt "nullable"
        string revokedReason "enum"
    }

    EMAIL_VERIFICATION_TOKEN {
        uuid id PK
        uuid userId FK
        string tokenHash
        datetime expiresAt
        datetime usedAt "nullable"
        datetime createdAt
    }

    PASSWORD_RESET_TOKEN {
        uuid id PK
        uuid userId FK
        string tokenHash
        datetime expiresAt
        datetime usedAt "nullable"
        datetime createdAt
    }

    ROLE {
        uuid id PK
        string name UK "MEMBER, EDITOR, ADMIN"
        string description
        datetime createdAt
    }

    PERMISSION {
        uuid id PK
        string name UK "challenge:create, etc."
        string description
        datetime createdAt
    }

    USER_ROLE {
        uuid id PK
        uuid userId FK
        uuid roleId FK
        datetime assignedAt
        uuid assignedBy FK "nullable"
    }

    ROLE_PERMISSION {
        uuid id PK
        uuid roleId FK
        uuid permissionId FK
    }

    CATEGORY {
        uuid id PK
        string name UK
        string slug UK
        string description
        int displayOrder
        datetime createdAt
    }

    TAG {
        uuid id PK
        string name UK
        string slug UK
        datetime createdAt
    }

    CHALLENGE {
        uuid id PK
        string slug UK
        string title
        string summary
        uuid authorId FK "→ USER"
        uuid reviewerId FK "nullable → USER"
        string state "enum lifecycle"
        uuid currentRevisionId FK "nullable"
        datetime publishedAt "nullable"
        datetime scheduledFor "nullable"
        datetime archivedAt "nullable"
        int revisionNumber "default 1"
        datetime createdAt
        datetime updatedAt
    }

    CHALLENGE_REVISION {
        uuid id PK
        uuid challengeId FK
        int revisionNumber
        string problemStatement
        string language
        text code "syntax-highlighted source"
        string difficulty "EASY, MEDIUM, HARD"
        uuid categoryId FK
        jsonb metadata "flexible extra fields"
        uuid authorId FK
        datetime createdAt
    }

    CHALLENGE_OPTION {
        uuid id PK
        uuid revisionId FK
        int displayOrder
        string label "A, B, C, D"
        string code "option code snippet"
        string explanation
        boolean isCorrect "exactly one true"
    }

    CHALLENGE_TAG {
        uuid id PK
        uuid challengeId FK
        uuid tagId FK
    }

    CHALLENGE_CORRECTED_CODE {
        uuid id PK
        uuid revisionId FK
        text correctedCode
        string takeaway
    }

    NOTIFICATION {
        uuid id PK
        uuid userId FK
        string type "enum: badge_earned, streak_milestone, etc."
        string title
        string message
        boolean read "default false"
        datetime readAt "nullable"
        datetime createdAt
    }

    ATTEMPT {
        uuid id PK
        uuid userId FK "nullable for guests"
        uuid challengeId FK
        uuid selectedOptionId FK
        boolean isCorrect
        int score
        boolean isGuest
        string guestSessionId "nullable, for guest dedup"
        datetime createdAt
    }

    STREAK {
        uuid id PK
        uuid userId FK
        int currentStreak "consecutive days"
        int longestStreak
        date lastAttemptDate
        datetime updatedAt
    }
    %% NOTE: STREAK is a materialized cache, recomputable from ATTEMPT(userId, createdAt).
    %% Source of truth = ATTEMPT records. STREAK is updated transactionally after each attempt.
    %% UNIQUE constraint on userId enforced at application level.

    BADGE {
        uuid id PK
        string name UK "FIRST_FIX, etc."
        string displayName
        string description
        string iconUrl
        string criteria "human-readable"
        datetime createdAt
    }

    USER_BADGE {
        uuid id PK
        uuid userId FK
        uuid badgeId FK
        datetime awardedAt
    }

    REPORT {
        uuid id PK
        uuid challengeId FK
        uuid reporterId FK "nullable for guests"
        string reportType "enum"
        string description
        string state "OPEN, IN_REVIEW, RESOLVED, DISMISSED"
        uuid resolverId FK "nullable"
        datetime resolvedAt "nullable"
        string resolution "nullable"
        datetime createdAt
    }

    AUDIT_LOG {
        uuid id PK
        uuid actorId FK "nullable"
        string action "enum"
        string entityType
        uuid entityId
        jsonb before "nullable"
        jsonb after "nullable"
        string ipAddress
        string userAgent
        datetime createdAt
    }

    OUTBOX_EVENT {
        uuid id PK
        string eventType
        string aggregateType
        uuid aggregateId
        jsonb payload
        boolean published "default false"
        datetime publishedAt "nullable"
        datetime createdAt
    }

    USER ||--|| USER_PROFILE : "has one"
    USER ||--o{ SESSION : "has many"
    USER ||--o{ EMAIL_VERIFICATION_TOKEN : "has many"
    USER ||--o{ PASSWORD_RESET_TOKEN : "has many"
    USER ||--o{ USER_ROLE : "has roles"
    USER ||--o{ ATTEMPT : "makes attempts"
    USER ||--o| STREAK : "has streak"
    USER ||--o{ USER_BADGE : "earns badges"
    USER ||--o{ REPORT : "files reports"
    USER ||--o{ AUDIT_LOG : "generates audit"

    ROLE ||--o{ USER_ROLE : "granted to users"
    ROLE ||--o{ ROLE_PERMISSION : "has permissions"
    PERMISSION ||--o{ ROLE_PERMISSION : "granted to roles"

    CATEGORY ||--o{ CHALLENGE_REVISION : "categorizes revisions"
    TAG ||--o{ CHALLENGE_TAG : "tags challenges"

    CHALLENGE ||--o{ CHALLENGE_REVISION : "has revisions"
    CHALLENGE ||--o{ ATTEMPT : "receives attempts"
    CHALLENGE ||--o{ CHALLENGE_TAG : "tagged with"
    CHALLENGE ||--o{ REPORT : "reported for"
    CHALLENGE }o--|| CHALLENGE_REVISION : "current revision"

    CHALLENGE_REVISION ||--o{ CHALLENGE_OPTION : "has options"
    CHALLENGE_REVISION ||--o| CHALLENGE_CORRECTED_CODE : "corrected code"

    ATTEMPT }o--|| CHALLENGE_OPTION : "selected option"
    USER_BADGE }o--|| BADGE : "badge type"
```

## Key Constraints

| Constraint | Type | Columns |
|-----------|------|---------|
| Unique normalized email | UNIQUE | `user(email)` |
| Unique challenge slug | UNIQUE | `challenge(slug)` |
| Unique published date | UNIQUE | `challenge(publishedAt)` where published |
| Unique scored attempt | UNIQUE | `attempt(userId, challengeId)` where userId NOT NULL |
| Unique user/badge | UNIQUE | `user_badge(userId, badgeId)` |
| One correct option | UNIQUE INDEX + APP | `CREATE UNIQUE INDEX uq_one_correct_option ON challenge_option(revisionId) WHERE isCorrect = true;` + application validation that at least one option exists |
| Session family | INDEX | `session(familyId)` for reuse detection |
| Audit append-only | APPLICATION | No UPDATE/DELETE on audit_log |

## Indexes (Performance)

```sql
-- Frequent queries
CREATE INDEX idx_attempt_user_challenge ON attempt(userId, challengeId);
CREATE INDEX idx_attempt_challenge_created ON attempt(challengeId, createdAt);
CREATE INDEX idx_session_user ON session(userId);
CREATE INDEX idx_session_family ON session(familyId);
CREATE INDEX idx_challenge_state ON challenge(state);
CREATE INDEX idx_challenge_scheduled ON challenge(scheduledFor) WHERE state = 'SCHEDULED';
CREATE INDEX idx_challenge_published_at ON challenge(publishedAt DESC);
CREATE INDEX idx_audit_entity ON audit_log(entityType, entityId);
CREATE INDEX idx_audit_actor ON audit_log(actorId, createdAt);
CREATE INDEX idx_outbox_unpublished ON outbox_event(published) WHERE published = false;
CREATE INDEX idx_user_badge_user ON user_badge(userId);
CREATE INDEX idx_streak_user ON streak(userId);
CREATE INDEX idx_report_state ON report(state);
CREATE INDEX idx_challenge_revision_challenge ON challenge_revision(challengeId);
CREATE INDEX idx_challenge_option_revision ON challenge_option(revisionId);
```
