# Authentication Flow

## Token Architecture

```
┌─────────────────────────────────────────────────┐
│                    Browser                        │
│                                                   │
│  JS Closure (module-scoped variable)              │
│  ┌───────────────────────────────────────────┐   │
│  │  accessToken: string | null               │   │
│  │  - Set on login/refresh                   │   │
│  │  - Cleared on logout                      │   │
│  │  - NEVER in localStorage/sessionStorage   │   │
│  └───────────────────────────────────────────┘   │
│                                                   │
│  HttpOnly Secure SameSite=Lax Cookie             │
│  ┌───────────────────────────────────────────┐   │
│  │  refresh_token: <hashed token>            │   │
│  │  - Set on login/refresh                   │   │
│  │  - Cleared on logout                      │   │
│  │  - Not accessible via JavaScript          │   │
│  └───────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
```

## Registration Flow

```
1. Client: POST /api/v1/auth/register
   Body: { email, displayName, password }

2. API:
   a. Validate DTO (email format, password min 8 chars, displayName 2-30 chars)
   b. Normalize email (lowercase, trim)
   c. Check uniqueness → 409 CONFLICT if exists
   d. Hash password (argon2id)
   e. Create User (emailVerified: false)
   f. Create UserProfile (displayName)
   g. Assign MEMBER role
   h. Generate verification token (crypto.randomBytes, SHA-256 hash stored)
   i. Queue verification email job (BullMQ)
   j. Audit log: USER_REGISTERED
   k. Return: { userId, message: "Check your email" }

3. Worker (async):
   a. Send verification email with link: /auth/verify?token=<raw>
```

## Email Verification Flow

```
1. User clicks link: GET /auth/verify?token=<raw>

2. API: GET /api/v1/auth/verify?token=<raw>
   a. Hash received token
   b. Look up EmailVerificationToken by hash
   c. Validate: exists, not expired (15 min), not already used
   d. Mark token as used (atomic: UPDATE ... WHERE used_at IS NULL)
   e. Mark user.emailVerified = true
   f. Audit log: EMAIL_VERIFIED
   g. Redirect to login page
```

## Login Flow

```
1. Client: POST /api/v1/auth/login
   Body: { email, password }

2. API:
   a. Validate DTO
   b. Look up user by normalized email
   c. Verify password (argon2id)
   d. Check emailVerified → 403 if not verified
   e. Rate limit check (5/min per email, 20/min per IP)
   f. Generate access token (JWT, 15 min expiry)
   g. Generate refresh token (crypto.randomBytes)
   h. Hash refresh token (SHA-256)
   i. Create Session:
      - userId
      - refreshTokenHash
      - familyId (new UUID per login, shared across rotations)
      - deviceLabel (parsed from User-Agent)
      - userAgentSummary
      - expiresAt (7 days)
   j. Set refresh token cookie: HttpOnly, Secure, SameSite=Lax, Path=/api/v1/auth/refresh
   k. Audit log: USER_LOGIN
   l. Return: { accessToken, user: { id, email, displayName, role } }
```

## Token Refresh Flow

```
1. Client: POST /api/v1/auth/refresh (auto-triggered when access token expires)
   Cookie: refresh_token=<hashed>

2. API:
   a. Extract refresh token from cookie
   b. Hash received token
   c. Look up Session by refreshTokenHash
   d. Validate: exists, not expired, not revoked
   e. Reuse detection: check if family's last rotation matches
      - If family was already rotated → STOLEN TOKEN: revoke entire family, return 401
   f. Revoke current session (set revokedAt, revokedReason: ROTATED)
   g. Generate new access token (15 min)
   h. Generate new refresh token
   i. Create new Session (same familyId)
   j. Set new refresh cookie
   k. Return: { accessToken }
```

## Logout Flow

```
1. Client: POST /api/v1/auth/logout
   Header: Authorization: Bearer <access_token>
   Cookie: refresh_token=<hashed>

2. API:
   a. Validate access token (JwtAuthGuard)
   b. Look up session by refresh token hash
   c. Revoke session (revokedAt, revokedReason: USER_LOGOUT)
   d. Clear refresh cookie
   e. Audit log: USER_LOGOUT
   f. Return: { message: "Logged out" }
```

## Password Reset Flow

```
1. Client: POST /api/v1/auth/forgot-password
   Body: { email }

2. API:
   a. Always return success (don't reveal if email exists)
   b. Look up user by email
   c. If user exists AND emailVerified:
      - Generate reset token (crypto.randomBytes)
      - Store hash in PasswordResetToken (15 min expiry)
      - Queue reset email job
      - Revoke ALL user sessions (security)
   d. Audit log: PASSWORD_RESET_REQUESTED (if user found)

3. User clicks email link → reset form

4. Client: POST /api/v1/auth/reset-password
   Body: { token, newPassword }

5. API:
   a. Hash received token
   b. Look up PasswordResetToken by hash
   c. Validate: exists, not expired, not used
   d. Atomic consume: UPDATE ... WHERE used_at IS NULL RETURNING *
   e. Hash new password (argon2id)
   f. Update user.passwordHash
   g. Revoke ALL remaining sessions
   h. Audit log: PASSWORD_RESET_COMPLETED
   i. Return: { message: "Password updated. Please log in." }
```

## Session Management Flow

```
1. List sessions: GET /api/v1/sessions
   - Returns all non-expired, non-revoked sessions for user
   - Marks current session (matching request token's session)

2. Revoke session: DELETE /api/v1/sessions/{sessionId}
   - Cannot revoke own current session
   - Sets revokedAt, revokedReason: USER_REVOKED

3. Revoke all: POST /api/v1/sessions/revoke-all
   - Revokes all except current session
   - Sets revokedReason: USER_REVOKED_ALL
```

## Token Lifetimes

| Token | Lifetime | Storage | Refreshes |
|-------|----------|---------|-----------|
| Access token | 15 minutes | JS closure | Via refresh flow |
| Refresh token | 7 days | HttpOnly cookie | Rotated on each use |
| Verification token | 15 minutes | DB (hashed) | No (single-use) |
| Reset token | 15 minutes | DB (hashed) | No (single-use) |
