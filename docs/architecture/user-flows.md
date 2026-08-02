# Bug Hunt — User Flows

## Flow 1: Guest Plays Daily Challenge

```
Visitor arrives at homepage
  │
  ▼
Sees hero: "CAN YOU SPOT THE BUG?"
  │
  ▼
Clicks "Play today's challenge"
  │
  ▼
Challenge page loads (GET /api/v1/challenges/today)
  │
  ├── No auth → OptionalAuthGuard passes null user
  ├── Challenge data returned (WITHOUT correct answer)
  │   ├── title, difficulty, category, tags
  │   ├── syntax-highlighted code
  │   ├── problem statement
  │   └── multiple-choice options (no isCorrect field)
  │
  ▼
Guest reads challenge, selects answer
  │
  ▼
Clicks Submit (POST /api/v1/challenges/{id}/attempt)
  │
  ├── Body: { selectedOptionId }
  ├── No auth token
  │
  ▼
Server computes score, returns result
  │
  ├── score (100 or 0)
  ├── correctOptionId
  ├── explanation for selected option
  ├── explanation for correct option
  ├── correctedCode
  ├── takeaway
  └── NOT persisted to leaderboard
  │
  ▼
Guest sees result
  │
  ├── Option to register ("Save your streak?")
  └── Share result (spoiler-safe)
```

## Flow 2: User Registers & Verifies Email

```
Guest clicks "Save your streak?"
  │
  ▼
Registration form
  │
  ├── email
  ├── displayName
  ├── password (min 8 chars, passphrase allowed)
  └── confirm password
  │
  ▼
POST /api/v1/auth/register
  │
  ├── Validate input
  ├── Normalize email
  ├── Check uniqueness
  ├── Hash password (argon2id)
  ├── Create user (emailVerified: false)
  ├── Create profile with displayName
  ├── Assign MEMBER role
  ├── Generate verification token
  ├── Queue verification email (BullMQ)
  └── Return: { userId, message: "Check your email" }
  │
  ▼
User checks email (MailHog in dev)
  │
  ▼
Clicks verification link
  │
  ▼
GET /api/v1/auth/verify?token=xxx
  │
  ├── Validate token (not expired, not used)
  ├── Mark email as verified
  ├── Mark token as used
  └── Redirect to login
  │
  ▼
Login form
  │
  ├── email
  └── password
  │
  ▼
POST /api/v1/auth/login
  │
  ├── Validate credentials
  ├── Check email verified
  ├── Create session (refresh token hash)
  ├── Generate access token (15 min)
  ├── Generate refresh token (7 days)
  ├── Set refresh cookie (HttpOnly Secure SameSite)
  └── Return: { accessToken, user }
  │
  ▼
Authenticated homepage
```

## Flow 3: Authenticated Challenge Attempt

```
User clicks "Play today's challenge"
  │
  ▼
Challenge page loads (GET /api/v1/challenges/today)
  │
  ├── Auth token present → JwtAuthGuard validates
  ├── Check if user already attempted this challenge
  │   ├── Yes → Show previous result
  │   └── No → Show challenge for first attempt
  │
  ▼
User selects answer, clicks Submit
  │
  ▼
POST /api/v1/challenges/{id}/attempt
  │
  ├── Body: { selectedOptionId }
  ├── JwtAuthGuard → userId resolved
  │
  ▼
Server (transactional):
  │
  ├── BEGIN TRANSACTION
  ├── Load challenge (must be PUBLISHED)
  ├── Check no prior scored attempt for this user/challenge
  ├── Load correct option from current revision
  ├── Compute score:
  │   ├── Correct: 100
  │   ├── First attempt correct: +20 bonus
  │   └── Incorrect: 0
  ├── Persist attempt
  ├── Update streak (consecutive days calculation)
  ├── Check badge eligibility:
  │   ├── FIRST_FIX: first correct answer ever
  │   ├── THREE_DAY_STREAK: 3-day streak
  │   ├── SEVEN_DAY_STREAK: 7-day streak
  │   ├── TEN_CORRECT: 10 correct answers
  │   ├── PERFECT_WEEK: 7 correct in a week
  │   └── CATEGORY_SPECIALIST: all challenges in one category
  ├── Award new badges (idempotent)
  ├── COMMIT TRANSACTION
  │
  ▼
Return result to client
  │
  ├── score
  ├── correctOptionId
  ├── explanations
  ├── correctedCode
  ├── takeaway
  └── newlyAwardedBadges (if any)
  │
  ▼
Share result (spoiler-safe)
```

## Flow 4: Admin Challenge Lifecycle

```
Editor creates draft
  │
  ▼
POST /api/v1/admin/challenges
  │
  ├── Body: { title, summary, problemStatement, language, code,
  │          options[], difficulty, categoryId, tagIds[] }
  ├── EDITOR role required (challenge:create permission)
  ├── Validate: at least 2 options, exactly 1 isCorrect
  ├── Create challenge (state: DRAFT)
  ├── Create first revision
  ├── Create options linked to revision
  └── Return: challenge with state DRAFT
  │
  ▼
Editor edits draft
  │
  ▼
PATCH /api/v1/admin/challenges/{id}
  │
  ├── Only own drafts
  ├── Only DRAFT state
  ├── Creates new revision (version bump)
  └── Returns updated challenge
  │
  ▼
Editor submits for review
  │
  ▼
POST /api/v1/admin/challenges/{id}/submit-review
  │
  ├── State: DRAFT → IN_REVIEW
  └── Validates: has options, has correct answer, has explanation
  │
  ▼
Admin reviews
  │
  ├── Reviews challenge content
  ├── May request changes (back to DRAFT)
  └── Approves (IN_REVIEW → APPROVED)
  │
  ▼
Admin schedules publication
  │
  ▼
POST /api/v1/admin/challenges/{id}/schedule
  │
  ├── Body: { scheduledFor: "2026-08-05" }
  ├── State: APPROVED → SCHEDULED
  ├── One published challenge per date enforced
  └── BullMQ job queued for scheduled time
  │
  ▼
At scheduled time (BullMQ worker):
  │
  ├── Load challenge (state: SCHEDULED)
  ├── Verify no conflict on date
  ├── Set publishedAt
  ├── State: SCHEDULED → PUBLISHED
  └── Audit log entry
  │
  ▼
Challenge appears on public homepage
```

## Flow 5: Report Challenge

```
User finds issue with challenge
  │
  ▼
Clicks "Report" on challenge page
  │
  ▼
Report form
  │
  ├── reportType (inaccurate answer, unclear explanation, etc.)
  └── description
  │
  ▼
POST /api/v1/reports
  │
  ├── Auth required (challenge:report permission)
  ├── Validate report type and description
  ├── Create report (state: OPEN)
  └── Audit log entry
  │
  ▼
Admin reviews report
  │
  ▼
PATCH /api/v1/admin/reports/{id}
  │
  ├── State transitions: OPEN → IN_REVIEW → RESOLVED/DISMISSED
  ├── Resolution notes required
  ├── Audit log entry
  └── If challenge needs fix → back to DRAFT
```

## Flow 6: Session Management

```
User opens Settings → Sessions
  │
  ▼
GET /api/v1/sessions
  │
  ├── Returns list of active sessions:
  │   ├── deviceLabel
  │   ├── userAgentSummary
  │   ├── createdAt
  │   ├── lastUsedAt
  │   └── isCurrent (matching request token)
  │
  ▼
User revokes specific session
  │
  ▼
DELETE /api/v1/sessions/{id}
  │
  ├── Cannot revoke own current session
  ├── Sets revokedAt and revokedReason
  └── Target session's refresh token becomes invalid
  │
  ▼
User revokes all other sessions
  │
  ▼
POST /api/v1/sessions/revoke-all
  │
  ├── Revokes all except current session
  └── Effective "logout everywhere else"
```

## Flow 7: Password Reset

```
User clicks "Forgot password?"
  │
  ▼
POST /api/v1/auth/forgot-password
  │
  ├── Body: { email }
  ├── Always returns success (don't reveal if email exists)
  ├── If email exists and verified:
  │   ├── Generate reset token (single-use, 1 hour expiry)
  │   ├── Queue reset email (BullMQ)
  │   └── Revoke all existing sessions (security)
  └── Return: "If an account exists, you'll receive a reset email"
  │
  ▼
User clicks reset link in email
  │
  ▼
Reset form
  │
  └── New password + confirm
  │
  ▼
POST /api/v1/auth/reset-password
  │
  ├── Body: { token, newPassword }
  ├── Validate token (not expired, not used)
  ├── Hash new password
  ├── Update password
  ├── Mark token as used
  ├── Revoke all sessions (security)
  └── Return: "Password updated. Please log in."
```
