# ADR-003: Authentication & Session Model

## Status

Accepted

## Context

Bug Hunt requires real authentication with session management, token rotation, reuse detection, and independent session revocation. The system must support both guest play and authenticated persistence. Security is a portfolio-grade deliverable.

## Decision

**JWT access tokens (in memory) + rotating refresh tokens (HttpOnly Secure SameSite cookie) + server-side session table.**

### Token Design

| Token | Lifetime | Storage | Purpose |
|-------|----------|---------|---------|
| Access token | 15 minutes | Browser memory (JS variable) | API authorization |
| Refresh token | 7 days | HttpOnly Secure SameSite=Strict cookie | Session续期 |

### Session Model

```
Session {
  id: UUID
  userId: FK → User
  refreshTokenHash: string (SHA-256)
  familyId: UUID (token family for reuse detection)
  deviceLabel: string
  userAgentSummary: string
  createdAt: DateTime (UTC)
  lastUsedAt: DateTime (UTC)
  expiresAt: DateTime (UTC)
  revokedAt: DateTime (nullable)
  revokedReason: enum (USER_LOGOUT, ADMIN_REVOKED, PASSWORD_RESET, TOKEN_REUSE, EXPIRED)
}
```

### Rotation Flow

1. Client sends refresh token cookie
2. Server validates: hash matches, not expired, not revoked, family valid
3. Server rotates: revoke old session, issue new access + refresh tokens, create new session with same familyId
4. If reused token detected (family already rotated): revoke entire family, return 401

### Password Hashing

Argon2id via `argon2` npm package.

### CSRF Analysis

**Decision: SameSite=Lax for refresh cookie.**

- Access token in JS closure (module-scoped variable, not React state or sessionStorage) → no CSRF on API calls
- Refresh token in HttpOnly Secure SameSite=Lax cookie → CSRF possible on refresh endpoint only
- `SameSite=Lax` chosen over `Strict` because `Strict` breaks OAuth redirects and external links
- Refresh endpoint protected by: Origin/Referer header validation against allowed origins
- Page reload: silent refresh via HttpOnly cookie → access token restored from refresh response
- Access token NEVER stored in localStorage, sessionStorage, or any persistent medium
- Frontend security test: confirm token not in sessionStorage/localStorage

### Rate Limiting Tiers

| Endpoint | Limit | Key | Response |
|----------|-------|-----|----------|
| Login | 5/min per email, 20/min per IP | email + IP | 429 + Retry-After |
| Register | 3/hour per IP | IP | 429 + Retry-After |
| Password reset request | 3/hour per email | email | 429 + Retry-After |
| Password reset submit | 3/hour per email | email | 429 + Retry-After |
| Refresh token | 10/min per session | session family | 429 + Retry-After |
| General API (authenticated) | 100/min per user | userId | 429 + Retry-After |
| General API (unauthenticated) | 30/min per IP | IP | 429 + Retry-After |
| Challenge attempt | 1/min per user per challenge | userId + challengeId | 429 + Retry-After |

### Guest Play Security

- Guest attempts reveal the correct answer after submission (same as authenticated)
- Guest cannot appear on leaderboard
- Guest scores are untrusted and cannot be migrated
- Guest local storage persistence is client-side only (untrusted)
## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| JWT + rotating refresh + server session | Industry standard, revocable, stateless access | More complex than stateless-only |
| Session-based (server cookie only) | Simplest revocation | No SPA-friendly, scaling requires shared session store |
| Stateless refresh tokens | No server storage | Cannot revoke individual sessions, no reuse detection |
| Passport.js | Popular NestJS integration | Often hides important logic behind abstraction |

## Consequences

+ Real session revocation (password reset kills sessions)
+ Token reuse detection prevents stolen refresh tokens
+ Access tokens stateless (no DB hit per request)
+ Server-side session enables device list and management
+ Aligns with portfolio demonstration goals
- Session table grows (cleanup job needed)
- Refresh endpoint needs CSRF consideration
- Must implement carefully (token rotation bugs are common)

## Follow-up

- Implement session cleanup cron (delete expired sessions)
- Add rate limiting to login and refresh endpoints
- Test token reuse detection exhaustively
- Document threat model in security docs
