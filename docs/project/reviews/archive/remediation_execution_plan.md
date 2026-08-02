# Remediation Execution Plan — Bug Hunt

**Created:** 2026-08-02
**Scope:** Phase A (Blockers) + Phase B (High ROI) — 12 validated items
**Method:** Detailed engineering analysis with source code evidence, dependency graph, and optimized execution order

---

## Executive Summary

| Metric | Value |
|--------|-------|
| Total items | 12 |
| Blockers (Phase A) | 6 |
| High ROI (Phase B) | 6 |
| Estimated implementation | ~10.5 hours |
| Estimated testing | ~4 hours |
| Estimated documentation | ~1 hour |
| **Total estimated** | **~15.5 hours** |

---

# Phase A — Blockers

---

## A-1: Add RolesGuard to Challenge Admin Endpoints

### Title
Privilege Escalation: Any MEMBER Can Publish/Review/Schedule/Archive Challenges

### Current Problem
Four admin-only challenge management endpoints use only `JwtAuthGuard` without `RolesGuard`. Any authenticated user with MEMBER role can perform admin operations.

### Source Code Evidence
**File:** `apps/api/src/challenges/challenges.controller.ts`
**Lines:** 124-182

```
Line 124-125: @Post(':id/review')
              @UseGuards(JwtAuthGuard)           ← Missing RolesGuard

Line 138-139: @Post(':id/schedule')
              @UseGuards(JwtAuthGuard)           ← Missing RolesGuard

Line 156-157: @Post(':id/publish')
              @UseGuards(JwtAuthGuard)           ← Missing RolesGuard

Line 170-171: @Post(':id/archive')
              @UseGuards(JwtAuthGuard)           ← Missing RolesGuard
```

**RolesGuard exists and IS used elsewhere:**
- `apps/api/src/audit/audit.controller.ts:15-16` — `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles('ADMIN')`
- `apps/api/src/reports/reports.controller.ts:30-31` — `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles('ADMIN')`

**The guard implementation:**
- `apps/api/src/auth/guards/roles.guard.ts:8-19` — Uses `Reflector` to read `ROLES_KEY` metadata, returns true if no roles required, checks `user.role` against required roles.

### Why It Matters

**Engineering Impact:** The state machine transitions for review/schedule/publish/archive are gated by `challengesService.transition()` which checks valid transitions — but any user can trigger them. The transition validation only checks if the state change is valid, not if the user has authority.

**Security Impact:** OWASP A01:2021 — Broken Access Control. A MEMBER can publish their own challenges without admin review, approve their own challenges, or archive published challenges. This is a privilege escalation vulnerability.

**Portfolio Impact:** Critical. A recruiter or senior engineer reviewing the code will immediately spot this. It signals incomplete understanding of authorization patterns.

**Recruiter Impact:** High. This is the kind of issue that gets flagged in code review interviews. "Did you apply the guard everywhere?" is a common follow-up question.

### Current Implementation
```typescript
// challenges.controller.ts:124-136
@Post(':id/review')
@UseGuards(JwtAuthGuard)           // ← Only authentication, no authorization
@ApiBearerAuth()
@ApiOperation({ summary: 'Review a challenge (ADMIN only)' })
async review(
  @Param('id', ParseUUIDPipe) id: string,
  @Body() dto: ReviewChallengeDto,
  @CurrentUser() user: JwtUser,
): Promise<ApiEnvelope<ChallengePublic>> {
  const challenge = await this.challengesService.review(id, dto.action, user.id, dto.feedback);
  return { data: challenge };
}
```

### Recommended Solution
Add `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles('ADMIN')` to all four endpoints. Follow the pattern already established in `audit.controller.ts`.

```typescript
@Post(':id/review')
@UseGuards(JwtAuthGuard, RolesGuard)    // ← Add RolesGuard
@Roles('ADMIN' as Role)                 // ← Add role requirement
@ApiBearerAuth()
@ApiOperation({ summary: 'Review a challenge (ADMIN only)' })
async review(...) { ... }
```

**Alternative approaches:**
1. Apply `RolesGuard` globally as `APP_GUARD` — **Not recommended.** Would require `@Roles()` on every endpoint, including public ones. Too invasive.
2. Create a custom `AdminGuard` combining JWT + role check — **Valid but redundant.** `RolesGuard` already does this.
3. **Recommended:** Apply `RolesGuard` per-endpoint as shown above. Minimal change, follows existing pattern.

### Estimated Work
| Task | Time |
|------|------|
| Implementation | 15 min |
| Testing (add guard test for each endpoint) | 30 min |
| Documentation (update ADR-003 if needed) | 0 min |
| **Total** | **45 min** |

### Risk
**Low.** The guard already works and is proven in other controllers. The change is mechanical.

### Dependencies
None.

---

## A-2: Add Role Check to Challenge Create Endpoint

### Title
Privilege Escalation: Any MEMBER Can Create Challenges

### Current Problem
The challenge creation endpoint lacks EDITOR/ADMIN role check. The Swagger annotation says "EDITOR/ADMIN" but no guard enforces this.

### Source Code Evidence
**File:** `apps/api/src/challenges/challenges.controller.ts`
**Lines:** 72-82

```
Line 72-73: @Post()
            @UseGuards(JwtAuthGuard)           ← Missing RolesGuard

Line 75:    @ApiOperation({ summary: 'Create a new challenge (EDITOR/ADMIN)' })
                         ↑ Swagger says EDITOR/ADMIN but nothing enforces it
```

### Why It Matters

**Engineering Impact:** Any authenticated user can create challenges, polluting the challenge pool with unvetted content. The admin workflow (create → submit for review → review → publish) is bypassed at step 1.

**Security Impact:** Medium. Not as severe as A-1 (publishing is more dangerous than creating), but still a privilege escalation.

**Portfolio Impact:** High. The Swagger annotation claiming "EDITOR/ADMIN" while not enforcing it is a red flag — it signals the developer knows the requirement but didn't implement it.

**Recruiter Impact:** Medium. Less visible than A-1 but still a code review catch.

### Current Implementation
```typescript
// challenges.controller.ts:72-82
@Post()
@UseGuards(JwtAuthGuard)           // ← Only authentication
@ApiBearerAuth()
@ApiOperation({ summary: 'Create a new challenge (EDITOR/ADMIN)' })
async create(
  @Body() dto: CreateChallengeDto,
  @CurrentUser() user: JwtUser,
): Promise<ApiEnvelope<ChallengePublic>> {
  const challenge = await this.challengesService.create(dto, user.id);
  return { data: challenge };
}
```

### Recommended Solution
```typescript
@Post()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('EDITOR', 'ADMIN' as Role)
@ApiBearerAuth()
@ApiOperation({ summary: 'Create a new challenge (EDITOR/ADMIN)' })
```

**Note:** The `@Roles('EDITOR', 'ADMIN')` decorator accepts multiple roles. The `RolesGuard` checks if the user's role is in the required list.

### Estimated Work
| Task | Time |
|------|------|
| Implementation | 5 min |
| Testing | 15 min |
| **Total** | **20 min** |

### Risk
**Low.** Same pattern as A-1.

### Dependencies
None, but should be done in the same PR as A-1.

---

## A-3: Generate TypeORM Migrations

### Title
No Database Migrations — App Cannot Start Against Fresh Database

### Current Problem
`data-source.ts` references `migrations: ['src/database/migrations/*.ts']` but the directory doesn't exist. With `synchronize: false`, the app cannot create its schema.

### Source Code Evidence
**File:** `apps/api/src/database/data-source.ts`
**Lines:** 10-12

```
Line 10: entities: ['src/**/*.entity.ts'],
Line 11: migrations: ['src/database/migrations/*.ts'],    ← References non-existent dir
Line 12: synchronize: false,                               ← No auto-sync
```

**Verification:**
```bash
$ ls apps/api/src/database/migrations/
No such file or directory
```

**16 entities exist that need migrations:**
- User, Session, Challenge, ChallengeOption, ChallengeRevision, ChallengeCorrectedCode, ChallengeTag, Category, Tag, Attempt, Streak, LeaderboardEntry, Notification, AuditLog, Report, UserReport

### Why It Matters

**Engineering Impact:** The app literally cannot start against a fresh database. `synchronize: false` is the production-safe setting, but without migrations, there's no way to create the schema. This is a deployment blocker.

**Security Impact:** Low directly, but high indirectly — if someone uses `synchronize: true` as a workaround, it can drop columns in production.

**Portfolio Impact:** Critical. A reviewer will try `docker-compose up` and the app will crash. This is the first thing anyone testing the project will encounter.

**Recruiter Impact:** High. "Your app doesn't start" is a deal-breaker for demo scenarios.

### Current Implementation
No implementation — the migration directory doesn't exist.

### Recommended Solution
Generate initial migrations using TypeORM CLI:

```bash
# In apps/api
npx typeorm migration:generate src/database/migrations/InitialSchema \
  --dataSource src/database/data-source.ts
```

This will generate a single migration file covering all 16 entities. TypeORM's `migration:generate` compares entity metadata against the database and creates the SQL.

**Alternative approaches:**
1. **Single migration (recommended):** One `InitialSchema` migration for the entire schema. Simple, clean, easy to understand.
2. **Per-entity migrations:** One migration per entity. More granular but overkill for an initial schema.
3. **Use `synchronize: true` for dev, migrations for prod:** Common pattern but adds complexity. Not needed for a portfolio project.

### Estimated Work
| Task | Time |
|------|------|
| Run TypeORM migration:generate | 15 min |
| Review generated SQL | 15 min |
| Test against fresh database | 30 min |
| Documentation (add migration instructions to README) | 15 min |
| **Total** | **1.25 hours** |

### Risk
**Low.** TypeORM's migration generator is well-tested. The generated SQL is standard DDL.

### Dependencies
None.

---

## A-4: Fix Refresh Token Cookie Flow

### Title
Broken Authentication: Refresh Token Cookie Never Set

### Current Problem
The login handler receives `@Res({ passthrough: true }) _res: Response` but never calls `res.cookie()`. The refresh endpoint reads from `req.cookies?.['refresh_token']` which doesn't exist. No `cookie-parser` middleware is configured.

### Source Code Evidence
**File:** `apps/api/src/auth/auth.controller.ts`
**Lines:** 41-93

**Login handler (lines 41-60):**
```typescript
@Post('login')
@Throttle({ default: { limit: 5, ttl: 60_000 } })
@HttpCode(HttpStatus.OK)
async login(
  @Body() dto: LoginDto,
  @Req() req: Request,
  @Res({ passthrough: true }) _res: Response,    // ← _res is UNUSED (underscore prefix)
): Promise<ApiEnvelope<AuthLoginResponse>> {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
  const userAgent = req.headers['user-agent'] ?? '';
  const result = await this.authService.login(dto, ip, userAgent);
  // ← NO res.cookie() call anywhere
  return {
    data: {
      accessToken: result.accessToken,
      user: result.user,
    },
  };
}
```

**Refresh handler (lines 62-76):**
```typescript
@Post('refresh')
@UseGuards(JwtAuthGuard)
@HttpCode(HttpStatus.OK)
@ApiBearerAuth()
async refresh(
  @Req() req: Request,
  @CurrentUser() _user: JwtUser,
): Promise<{ data: { accessToken: string } }> {
  // In production, refresh token comes from HttpOnly cookie
  const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
  // ↑ req.cookies is undefined without cookie-parser middleware
  const userAgent = req.headers['user-agent'] ?? '';
  const result = await this.authService.refresh(refreshToken, userAgent);
  return { data: result };
}
```

**Logout handler (lines 78-93):**
```typescript
async logout(...) {
  const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
  await this.authService.logout(user.id, refreshToken);
  res.clearCookie('refresh_token');    // ← Clears a cookie that was never set
  return { data: { message: 'Logged out' } };
}
```

**Missing `cookie-parser` middleware:**
- `apps/api/src/main.ts` — No `cookieParser()` import or `app.use(cookieParser())` call.
- `package.json` — `cookie-parser` is not in dependencies.

### Why It Matters

**Engineering Impact:** The entire refresh token flow is broken. The token is generated and stored in the database (with SHA-256 hashing and family-based reuse detection — genuinely good security), but never delivered to the client. The refresh endpoint reads from a cookie that doesn't exist. The logout clears a cookie that was never set.

**Security Impact:** High. Without refresh tokens, clients must re-authenticate on every access token expiry (15 minutes). This forces users to log in frequently, or worse, developers might extend access token lifetime as a workaround, reducing security.

**Portfolio Impact:** Critical. The auth flow is the first thing anyone tests. "Login works but refresh doesn't" is a demo-breaking bug.

**Recruiter Impact:** High. Auth is a senior-level concern. Broken auth signals incomplete implementation.

### Current Implementation
The auth flow is:
1. User calls `POST /auth/login` with email/password
2. Server generates accessToken + refreshToken
3. Server stores refreshToken hash in database with session metadata
4. Server returns only `accessToken` in response body ← **BUG: refreshToken never sent**
5. Client stores accessToken (no cookie)
6. When accessToken expires, client calls `POST /auth/refresh`
7. Server tries to read `req.cookies['refresh_token']` ← **BUG: no cookie-parser, no cookie set**
8. Server gets empty string, refresh fails
9. User must re-login

### Recommended Solution

**Step 1: Install cookie-parser**
```bash
pnpm add cookie-parser
pnpm add -D @types/cookie-parser
```

**Step 2: Add middleware in main.ts**
```typescript
import cookieParser from 'cookie-parser';
// ...
app.use(cookieParser());
```

**Step 3: Set HttpOnly cookie in login handler**
```typescript
async login(
  @Body() dto: LoginDto,
  @Req() req: Request,
  @Res({ passthrough: true }) res: Response,    // ← Remove underscore
): Promise<ApiEnvelope<AuthLoginResponse>> {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
  const userAgent = req.headers['user-agent'] ?? '';
  const result = await this.authService.login(dto, ip, userAgent);

  // Set refresh token as HttpOnly cookie
  res.cookie('refresh_token', result.refreshToken, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'lax',                              // Per ADR-003 decision
    maxAge: 7 * 24 * 60 * 60 * 1000,             // 7 days
    path: '/auth',                                // Only sent to auth endpoints
  });

  return {
    data: {
      accessToken: result.accessToken,
      user: result.user,
    },
  };
}
```

**Step 4: Also set cookie in refresh handler**
```typescript
async refresh(...) {
  // ... existing logic ...
  res.cookie('refresh_token', newRefreshToken, { /* same options */ });
  return { data: { accessToken: result.accessToken } };
}
```

**Alternative approaches:**
1. **HttpOnly cookie (recommended):** Most secure. Cookie is not accessible via JavaScript, protecting against XSS token theft.
2. **Response body only:** Return refreshToken in response body. Less secure — accessible via JS.
3. **Authorization header:** Client sends refreshToken in custom header. Works but non-standard for refresh tokens.

**Recommended:** HttpOnly cookie. This is the industry standard for refresh tokens and aligns with ADR-003.

### Estimated Work
| Task | Time |
|------|------|
| Install cookie-parser + types | 5 min |
| Add middleware to main.ts | 5 min |
| Update login handler | 15 min |
| Update refresh handler | 15 min |
| Update logout handler | 5 min |
| Testing (unit + integration) | 45 min |
| Documentation (update ADR-003) | 15 min |
| **Total** | **1.75 hours** |

### Risk
**Medium.** Requires understanding cookie security properties (httpOnly, secure, sameSite, path, maxAge). Getting these wrong can introduce security vulnerabilities.

### Dependencies
None, but should be tested end-to-end before merging.

---

## A-5: Use config.getOrThrow for JWT Secret

### Title
Insecure JWT Secret Fallback

### Current Problem
If `JWT_ACCESS_SECRET` env var is missing, the app silently uses `'dev-access-secret-change-me'` — a publicly known weak secret.

### Source Code Evidence
**File:** `apps/api/src/auth/auth.module.ts`
**Line:** 18

```typescript
const secret = config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me';
```

**File:** `apps/api/src/auth/strategies/jwt.strategy.ts`
**Line:** 25

```typescript
secretOrKey: config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me',
```

**File:** `docker-compose.yml`
**Line:** 67

```yaml
JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET:-change-me-in-production}
```

### Why It Matters

**Engineering Impact:** The app silently uses a known-weak secret in production if the env var is missing. There's no startup error, no warning, no indication that security is compromised.

**Security Impact:** High. Any attacker who knows the fallback secret can forge valid JWT tokens. The secret is in the source code — it's publicly known.

**Portfolio Impact:** Medium. A security-conscious reviewer will grep for hardcoded secrets.

**Recruiter Impact:** Medium. "Hardcoded secrets" is a common interview topic.

### Current Implementation
```typescript
// auth.module.ts:17-18
useFactory: (config: ConfigService) => {
  const secret = config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me';
  // ↑ Falls back silently if env var missing
```

### Recommended Solution
```typescript
const secret = config.getOrThrow<string>('jwt.accessSecret');
// ↑ Throws ConfigKeyNotFoundError on startup if env var missing
```

**Also update:**
- `jwt.strategy.ts:25` — same change
- `docker-compose.yml:67` — remove default: `JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET}` (no `:-` default)

**Alternative approaches:**
1. **`config.getOrThrow` (recommended):** Fails fast on startup. Clear error message.
2. **Validate in a startup hook:** More control over error message but more code.
3. **Use a schema validator (zod/joi):** Validates all env vars at startup. More thorough but overkill for one secret.

**Recommended:** `config.getOrThrow`. Simple, effective, NestJS-native.

### Estimated Work
| Task | Time |
|------|------|
| Implementation (3 files) | 10 min |
| Testing (verify startup failure without env var) | 15 min |
| **Total** | **25 min** |

### Risk
**Low.** Direct replacement. The app will crash on startup if env var is missing — which is the desired behavior.

### Dependencies
None.

---

## A-6: Add output: 'standalone' to next.config.ts

### Title
Web Docker Build Will Fail — Missing Standalone Output

### Current Problem
`next.config.ts` doesn't include `output: 'standalone'`, but the Dockerfile copies `.next/standalone` which won't exist.

### Source Code Evidence
**File:** `apps/web/next.config.ts`
**Lines:** 1-8

```typescript
const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@bug-hunt/ui', '@bug-hunt/api-client', '@bug-hunt/contracts'],
  // ← Missing: output: 'standalone'
};
```

**File:** `apps/web/Dockerfile`
**Line:** 29

```dockerfile
COPY --from=builder /app/apps/web/.next/standalone ./
                                  ↑ This directory won't exist without standalone output
```

### Why It Matters

**Engineering Impact:** The web Docker build will fail at the COPY step. The `.next/standalone` directory is only generated when `output: 'standalone'` is configured.

**Security Impact:** None directly.

**Portfolio Impact:** High. If anyone tries `docker-compose build web`, it will fail. This is a demo-breaking issue.

**Recruiter Impact:** Medium. Docker issues are visible during demos.

### Current Implementation
```typescript
// next.config.ts
const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@bug-hunt/ui', '@bug-hunt/api-client', '@bug-hunt/contracts'],
};
```

### Recommended Solution
```typescript
const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  transpilePackages: ['@bug-hunt/ui', '@bug-hunt/api-client', '@bug-hunt/contracts'],
};
```

### Estimated Work
| Task | Time |
|------|------|
| Implementation | 2 min |
| Testing (verify Docker build succeeds) | 10 min |
| **Total** | **12 min** |

### Risk
**Low.** One line addition. Well-documented Next.js feature.

### Dependencies
None.

---

# Phase B — High ROI

---

## B-1: Fix cleanupExpired Session Method

### Title
Broken Session Cleanup — Deletes Nothing

### Current Problem
`cleanupExpired()` passes `new Date()` as an equality value via unsafe type cast. TypeORM's `delete({ expiresAt: new Date() })` does exact equality match, not `< now`.

### Source Code Evidence
**File:** `apps/api/src/sessions/sessions.service.ts`
**Lines:** 97-102

```typescript
async cleanupExpired(): Promise<number> {
  const result = await this.sessionRepo.delete({
    expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
  });
  return result.affected ?? 0;
}
```

**The type cast:** `new Date() as unknown as ReturnType<typeof IsNull>` — This casts a Date to IsNull's return type, which is a TypeORM condition. The cast hides the type error but doesn't fix the semantics.

**What actually happens:** TypeORM generates `DELETE FROM sessions WHERE expires_at = $1` with the current timestamp. This only deletes sessions expiring at the exact millisecond — effectively nothing.

### Why It Matters

**Engineering Impact:** Expired sessions accumulate indefinitely. The session table grows without bound. The refresh token rotation with family-based reuse detection (genuinely good security) is undermined because old sessions are never cleaned up.

**Security Impact:** Medium. Old sessions remain valid until they naturally expire. If a session is compromised, revoking the family works, but expired sessions stay in the DB.

**Portfolio Impact:** Low. Not visible to users, but a code reviewer will spot the type cast hack.

**Recruiter Impact:** Low. This is a backend detail.

### Current Implementation
```typescript
// sessions.service.ts:97-102
async cleanupExpired(): Promise<number> {
  const result = await this.sessionRepo.delete({
    expiresAt: new Date() as unknown as ReturnType<typeof IsNull>,
  });
  return result.affected ?? 0;
}
```

### Recommended Solution
```typescript
import { LessThan } from 'typeorm';

async cleanupExpired(): Promise<number> {
  const result = await this.sessionRepo.delete({
    expiresAt: LessThan(new Date()),
  });
  return result.affected ?? 0;
}
```

**Alternative approaches:**
1. **`LessThan` operator (recommended):** TypeORM-native, clean, type-safe.
2. **Query builder:** `this.sessionRepo.createQueryBuilder().where('expires_at < :now', { now: new Date() }).delete().execute()` — More verbose but explicit.
3. **Raw SQL:** `DELETE FROM sessions WHERE expires_at < NOW()` — Most explicit but bypasses TypeORM.

**Recommended:** `LessThan` operator. Clean, type-safe, follows TypeORM conventions.

### Estimated Work
| Task | Time |
|------|------|
| Implementation | 5 min |
| Testing (unit test with mock repo) | 15 min |
| **Total** | **20 min** |

### Risk
**Low.** Direct replacement. The fix is obvious once you see the bug.

### Dependencies
None.

---

## B-2: Compute timeTaken Server-Side

### Title
Score Manipulation: Client Controls Time Input

### Current Problem
`timeTaken` is submitted by the client in `SubmitAttemptDto`. Submitting `timeTaken: 0` gives maximum time bonus. The spec says scoring should be server-authoritative.

### Source Code Evidence
**File:** `apps/api/src/attempts/dto/submit-attempt.dto.ts`
**Lines:** 13-22

```typescript
@ApiProperty({
  description: 'Time taken to answer in seconds',
  example: 45,
  minimum: 0,
  maximum: 3600,
})
@IsInt()
@Min(0)
@Max(3600)
timeTaken!: number;                    // ← Client submits this
```

**File:** `apps/api/src/scoring/scoring.service.ts`
**Lines:** 48-51

```typescript
const timeBonus = Math.max(
  0,
  Math.floor(TIME_BONUS_MAX - (timeTaken / maxTime) * TIME_BONUS_MAX),
);
// ↑ If timeTaken = 0, timeBonus = TIME_BONUS_MAX (50 points)
```

**File:** `apps/api/src/scoring/scoring.constants.ts`
**Line:** 16

```typescript
export const TIME_BONUS_MAX = 50;
```

**Spec value (from contracts):**
```typescript
// packages/contracts/src/index.ts:54-55
export const SCORE_CORRECT = 100;
export const SCORE_FIRST_ATTEMPT_BONUS = 20;
// No time bonus in V1
```

### Why It Matters

**Engineering Impact:** The scoring formula is client-trusted. Any user can submit `timeTaken: 0` and get maximum time bonus (50 points). This undermines the competitive integrity of the game.

**Security Impact:** Medium. Score manipulation in a game context. Not a data breach, but defeats the purpose of the scoring system.

**Portfolio Impact:** High. The spec explicitly says "server-authoritative scoring" (ADR-006). Having client-controlled scoring contradicts the architecture decision.

**Recruiter Impact:** High. "How do you prevent cheating?" is a common systems design question.

### Current Implementation
1. Client submits `{ selectedOptionId, timeTaken }` to `POST /attempts/:id/submit`
2. `AttemptsService.submitAnswer()` receives `SubmitAttemptDto` with `timeTaken`
3. Passes `timeTaken` directly to `scoringService.calculateScore({ timeTaken })`
4. Scoring service computes time bonus from client-provided value

### Recommended Solution

**Option 1: Compute from creation timestamp (recommended)**
```typescript
// In AttemptsService.submitAnswer()
const attempt = await this.attemptRepo.findOneBy({ id });
const timeTaken = Math.floor((Date.now() - attempt.createdAt.getTime()) / 1000);
// Use server-computed timeTaken instead of client value
```

**Option 2: Remove time bonus entirely for V1**
```typescript
// In scoring.service.ts
const timeBonus = 0;  // V1: no time bonus per spec
```

**Option 3: Keep client timeTaken but cap it**
```typescript
// In scoring.service.ts
const serverTime = Math.floor((Date.now() - attempt.createdAt.getTime()) / 1000);
const timeTaken = Math.min(clientTimeTaken, serverTime);  // Can't be faster than real time
```

**Comparison:**
| Option | Pros | Cons |
|--------|------|------|
| Server-computed | Fully server-authoritative, no client trust | Requires `createdAt` on Attempt entity |
| Remove time bonus | Simplest, matches spec V1 exactly | Loses a game mechanic |
| Client + cap | Preserves client UX, prevents obvious cheating | Still partially client-trusted |

**Recommended:** Option 1 (server-computed). It's the most secure and aligns with the server-authoritative scoring principle.

### Estimated Work
| Task | Time |
|------|------|
| Implementation (remove timeTaken from DTO, compute in service) | 45 min |
| Update contracts package (remove timeTaken from type) | 15 min |
| Testing (verify score calculation) | 30 min |
| Documentation (update scoring docs) | 15 min |
| **Total** | **1.75 hours** |

### Risk
**Medium.** Changes the API contract. Clients submitting `timeTaken` will get errors. Need to version the API or coordinate the change.

### Dependencies
None.

---

## B-3: Fix Leaderboard N+1 Query

### Title
Performance: Leaderboard Issues 50+ Queries Per Page Load

### Current Problem
The leaderboard service fetches each user individually in a loop after the aggregation query. 50 leaderboard entries = 51 queries.

### Source Code Evidence
**File:** `apps/api/src/leaderboard/leaderboard.service.ts`
**Lines:** 109-122

```typescript
// Enrich with user display info
const entries: LeaderboardEntry[] = [];
for (let i = 0; i < rawEntries.length; i++) {
  const raw = rawEntries[i]!;
  const user = await this.userRepo.findOneBy({ id: raw.userId });  // ← N+1!
  if (!user) continue;

  entries.push({
    rank: offset + i + 1,
    userId: raw.userId,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    totalScore: parseInt(raw.totalScore, 10),
    challengesCompleted: parseInt(raw.challengesCompleted, 10),
  });
}
```

**The aggregation query (lines 95-105):**
```typescript
const rawEntries = await this.attemptRepo
  .createQueryBuilder('a')
  .select('a.user_id', 'userId')
  .addSelect('SUM(a.score)', 'totalScore')
  .addSelect('COUNT(DISTINCT a.challenge_id)', 'challengesCompleted')
  .where('a.user_id IS NOT NULL')
  .andWhere('a.is_guest = false')
  .groupBy('a.user_id')
  .orderBy('"totalScore"', 'DESC')
  .addOrderBy('"challengesCompleted"', 'DESC')
  .limit(limit)
  .offset(offset)
  .getRawMany();
// Then loops over results with findOneBy ← N+1
```

### Why It Matters

**Engineering Impact:** With 50 entries per page, this is 51 database queries. With 10,000 users, it's 10,001 queries. The N+1 pattern is a classic performance anti-pattern.

**Security Impact:** None directly, but slow responses can be a DoS vector.

**Portfolio Impact:** Medium. N+1 queries are a well-known anti-pattern that senior engineers will spot immediately.

**Recruiter Impact:** Medium. "How would you optimize this?" is a common follow-up question.

### Current Implementation
1. Aggregate scores with SQL GROUP BY (efficient)
2. Fetch user display info one-by-one in a loop (inefficient)

### Recommended Solution

**Option 1: JOIN query (recommended)**
```typescript
const rawEntries = await this.attemptRepo
  .createQueryBuilder('a')
  .select('a.user_id', 'userId')
  .addSelect('u.display_name', 'displayName')
  .addSelect('u.avatar_url', 'avatarUrl')
  .addSelect('SUM(a.score)', 'totalScore')
  .addSelect('COUNT(DISTINCT a.challenge_id)', 'challengesCompleted')
  .innerJoin('users', 'u', 'u.id = a.user_id')
  .where('a.user_id IS NOT NULL')
  .andWhere('a.is_guest = false')
  .groupBy('a.user_id')
  .groupBy('u.display_name, u.avatar_url')
  .orderBy('"totalScore"', 'DESC')
  .limit(limit)
  .offset(offset)
  .getRawMany();
```

**Option 2: Batch lookup (IN clause)**
```typescript
const userIds = rawEntries.map(r => r.userId);
const users = await this.userRepo.findBy({ id: In(userIds) });
const userMap = new Map(users.map(u => [u.id, u]));
```

**Option 3: Use materialized LeaderboardEntry entity**
The entity exists at `apps/api/src/leaderboard/entities/leaderboard-entry.entity.ts` with denormalized `displayName` and `avatarUrl`. A background job could populate this table, and the service would read from it with a single query.

**Comparison:**
| Option | Pros | Cons |
|--------|------|------|
| JOIN | Single query, most efficient | More complex SQL |
| Batch IN | Simple, still 2 queries | Still 2 queries |
| Materialized | Fastest reads, pre-computed | Requires background job |

**Recommended:** Option 1 (JOIN) for immediate fix. Option 3 (materialized) as a follow-up.

### Estimated Work
| Task | Time |
|------|------|
| Implementation (rewrite query) | 30 min |
| Testing (verify leaderboard output) | 30 min |
| **Total** | **1 hour** |

### Risk
**Low.** The query change is straightforward. The existing test structure can be reused.

### Dependencies
None.

---

## B-4: Align Scoring Formula with Spec

### Title
Spec Deviation: Scoring Adds Undocumented Bonuses

### Current Problem
The implementation adds time bonus (50 max), streak bonus (50 max), and difficulty multiplier (up to 3×) — none of which are in the spec. The spec says `100 + 20 (first attempt)`.

### Source Code Evidence
**File:** `apps/api/src/scoring/scoring.constants.ts`
**Lines:** 1-36

```typescript
export const BASE_POINTS = 100;
export const TIME_BONUS_MAX = 50;              // ← Not in spec
export const STREAK_BONUS_PER_DAY = 10;        // ← Not in spec
export const STREAK_BONUS_MAX = 50;            // ← Not in spec
export const DEFAULT_MAX_TIME_SECONDS = 300;   // ← Not in spec
export const DIFFICULTY_MULTIPLIERS: Record<string, number> = {
  EASY: 1.0,
  MEDIUM: 1.5,
  HARD: 2.0,
  EXPERT: 3.0,                                 // ← EXPERT not in contracts
};
```

**File:** `packages/contracts/src/index.ts`
**Lines:** 18, 54-55

```typescript
export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;  // ← No EXPERT
export const SCORE_CORRECT = 100;
export const SCORE_FIRST_ATTEMPT_BONUS = 20;
// No time bonus, no streak bonus, no difficulty multiplier
```

**File:** `apps/api/src/scoring/scoring.service.ts`
**Lines:** 44-63

```typescript
const base = BASE_POINTS;
const timeBonus = Math.max(0, Math.floor(TIME_BONUS_MAX - (timeTaken / maxTime) * TIME_BONUS_MAX));
const streakBonus = Math.min(currentStreak * STREAK_BONUS_PER_DAY, STREAK_BONUS_MAX);
const difficultyMultiplier = DIFFICULTY_MULTIPLIERS[difficulty] ?? 1.0;
const total = Math.floor((base + timeBonus + streakBonus) * difficultyMultiplier);
```

### Why It Matters

**Engineering Impact:** The contracts package defines the public API types, but the scoring service deviates. This creates confusion about what the actual scoring formula is. The EXPERT difficulty in scoring.constants.ts doesn't exist in the contracts DIFFICULTIES array.

**Security Impact:** None directly, but undocumented behavior can lead to unexpected scoring.

**Portfolio Impact:** High. The spec (ADR-006) says "server-authoritative scoring." Having undocumented deviations signals weak version discipline.

**Recruiter Impact:** Medium. "Why does your implementation differ from your spec?" is a probing question.

### Current Implementation
```
score = floor((100 + timeBonus + streakBonus) * difficultyMultiplier)
```
Where:
- timeBonus = max(0, 50 - (timeTaken/300) * 50)
- streakBonus = min(streak * 10, 50)
- difficultyMultiplier = { EASY: 1.0, MEDIUM: 1.5, HARD: 2.0, EXPERT: 3.0 }

### Recommended Solution

**Option 1: Align with spec V1 (recommended)**
```typescript
// scoring.service.ts
const total = isCorrect
  ? (BASE_POINTS + (isFirstAttempt ? SCORE_FIRST_ATTEMPT_BONUS : 0))
  : SCORE_INCORRECT;
```

**Option 2: Document as intentional deviation**
Create an ADR explaining why the scoring was extended beyond V1 spec.

**Option 3: Keep extended scoring, fix EXPERT inconsistency**
Remove EXPERT from DIFFICULTY_MULTIPLIERS (it's not in contracts) and document the extended formula.

**Recommended:** Option 1 for V1. The extended scoring can be added in V2 with proper spec updates.

### Estimated Work
| Task | Time |
|------|------|
| Implementation (simplify scoring formula) | 30 min |
| Remove unused constants | 5 min |
| Update contracts if needed | 15 min |
| Testing (verify score calculation) | 30 min |
| Documentation (update scoring docs) | 15 min |
| **Total** | **1.5 hours** |

### Risk
**Low.** Simplifying the formula reduces complexity. The existing test cases can be adapted.

### Dependencies
None, but should be coordinated with B-2 (timeTaken removal) if both are done.

---

## B-5: Replace Placeholder Tests

### Title
Zero Regression Protection: 3 of 7 Test Files Are Placeholders

### Current Problem
Three test files contain `expect(true).toBe(true)` — they always pass regardless of code changes.

### Source Code Evidence
**File:** `apps/api/src/health/health.controller.spec.ts`
**Lines:** 1-7

```typescript
import { describe, it, expect } from 'vitest';

describe('Health Controller', () => {
  it('should be importable', () => {
    expect(true).toBe(true);           // ← Always passes
  });
});
```

**File:** `apps/worker/src/worker.module.spec.ts`
**Lines:** 1-7 (identical pattern)

**File:** `apps/web/src/app/page.spec.tsx`
**Lines:** 1-7 (identical pattern)

### Why It Matters

**Engineering Impact:** These tests inflate the test count (43/43 passing) without providing any regression protection. A developer could break the health endpoint and the test would still pass.

**Security Impact:** None directly, but false confidence in test coverage is a risk.

**Portfolio Impact:** High. A reviewer will grep for `expect(true).toBe(true)` and immediately question test quality.

**Recruiter Impact:** High. "Your tests don't test anything" is a damaging observation.

### Current Implementation
```typescript
// health.controller.spec.ts
describe('Health Controller', () => {
  it('should be importable', () => {
    expect(true).toBe(true);
  });
});
```

### Recommended Solution

**Health controller test:**
```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller.js';
import { describe, it, expect, vi } from 'vitest';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return health status', () => {
    const result = controller.check();
    expect(result).toHaveProperty('status');
    expect(result.status).toBe('ok');
  });
});
```

**Worker module test:**
```typescript
import { describe, it, expect } from 'vitest';

describe('WorkerModule', () => {
  it('should be importable', async () => {
    const { WorkerModule } = await import('./worker.module.js');
    expect(WorkerModule).toBeDefined();
  });
});
```

**Web page test:**
```typescript
import { render, screen } from '@testing-library/react';
import Page from './page';
import { describe, it, expect } from 'vitest';

describe('Page', () => {
  it('renders the hero heading', () => {
    render(<Page />);
    expect(screen.getByText('CAN YOU SPOT THE BUG?')).toBeInTheDocument();
  });
});
```

### Estimated Work
| Task | Time |
|------|------|
| Health controller test | 15 min |
| Worker module test | 10 min |
| Web page test (requires @testing-library/react) | 30 min |
| **Total** | **55 min** |

### Risk
**Low.** These are simple tests. The health controller and worker module are straightforward.

### Dependencies
None.

---

## B-6: Filter Public Challenge List to PUBLISHED

### Title
Information Disclosure: Unauthenticated Users Can Enumerate Draft Challenges

### Current Problem
The challenge list endpoint accepts all states including DRAFT, IN_REVIEW, REJECTED — even for unauthenticated users.

### Source Code Evidence
**File:** `apps/api/src/challenges/dto/list-challenges.dto.ts`
**Lines:** 14-18

```typescript
export class ListChallengesDto {
  @ApiPropertyOptional({ enum: CHALLENGE_STATES })
  @IsOptional()
  @IsEnum(CHALLENGE_STATES)
  state?: ChallengeState;                    // ← Accepts all 7 states
```

**File:** `apps/api/src/challenges/challenges.controller.ts`
**Lines:** 39-56

```typescript
@Get()
@ApiOperation({ summary: 'List challenges (public)' })
async findAll(
  @Query() query: ListChallengesDto,
): Promise<ApiEnvelope<{ items: ChallengePublic[]; total: number }>> {
  // ← No auth guard, no state filter
  const result = await this.challengesService.findAll(query);
  return { data: result };
}
```

**Available states (from contracts):**
```typescript
CHALLENGE_STATES = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']
```

### Why It Matters

**Engineering Impact:** Unauthenticated users can query `GET /challenges?state=DRAFT` to see unpublished challenges. This leaks work-in-progress content and internal review feedback.

**Security Impact:** Low-Medium. Information disclosure. Not a data breach, but exposes internal state.

**Portfolio Impact:** Medium. A reviewer will check if the public API leaks internal state.

**Recruiter Impact:** Low. This is a backend detail.

### Current Implementation
```typescript
// challenges.controller.ts:39-56
@Get()
@ApiOperation({ summary: 'List challenges (public)' })
async findAll(@Query() query: ListChallengesDto) {
  const result = await this.challengesService.findAll(query);
  return { data: result };
}
```

### Recommended Solution

**Option 1: Force PUBLISHED for unauthenticated requests (recommended)**
```typescript
@Get()
@ApiOperation({ summary: 'List challenges (public)' })
async findAll(
  @Query() query: ListChallengesDto,
  @Req() req: Request,
) {
  // If not authenticated, force PUBLISHED only
  if (!req.user) {
    query.state = 'PUBLISHED';
  }
  const result = await this.challengesService.findAll(query);
  return { data: result };
}
```

**Option 2: Create separate endpoints**
- `GET /challenges` — public, PUBLISHED only
- `GET /challenges/admin` — authenticated, all states

**Option 3: Use guard to filter**
```typescript
@Get()
@UseGuards(OptionalJwtAuthGuard)
async findAll(@Query() query: ListChallengesDto, @CurrentUser() user?: JwtUser) {
  if (!user) query.state = 'PUBLISHED';
  // ...
}
```

**Recommended:** Option 1 or 3. Both are clean. Option 3 is more NestJS-idiomatic.

### Estimated Work
| Task | Time |
|------|------|
| Implementation | 15 min |
| Testing (verify unauthenticated vs authenticated) | 20 min |
| **Total** | **35 min** |

### Risk
**Low.** Straightforward filter addition.

### Dependencies
None.

---

# Dependency Graph

```
Independent (can be done in any order):
├── A-1: RolesGuard admin endpoints ─────────┐
├── A-2: RolesGuard challenge create ────────┤ Same PR
├── A-3: Generate migrations ────────────────┤ Independent
├── A-5: JWT secret getOrThrow ──────────────┤ Independent
├── A-6: next.config standalone ─────────────┤ Independent
├── B-1: Fix cleanupExpired ─────────────────┤ Independent
├── B-3: Fix leaderboard N+1 ────────────────┤ Independent
├── B-5: Replace placeholder tests ──────────┤ Independent
└── B-6: Filter challenge list ──────────────┘ Independent

Groups well:
├── A-1 + A-2 → Same PR (RolesGuard changes)
├── B-2 + B-4 → Same PR (scoring changes)
└── A-4 → Standalone PR (auth flow changes)

Unblocks nothing:
All items are independent. No item blocks another.
```

---

# Execution Order

Sorted by: portfolio impact × security impact × lowest risk × learning value

| Order | Item | Effort | Why This Order |
|-------|------|--------|----------------|
| **1** | **A-1 + A-2** | 45 min | Highest security + portfolio impact. Mechanical fix. 2 items, 1 PR. |
| **2** | **A-3** | 1.25 hr | Critical blocker (app won't start). High portfolio impact. |
| **3** | **A-4** | 1.75 hr | Broken auth is demo-critical. High learning value (cookie security). |
| **4** | **A-5** | 25 min | Quick win. High security impact. 3 files, 1 line each. |
| **5** | **A-6** | 12 min | Quick win. Docker build will fail without this. |
| **6** | **B-5** | 55 min | High portfolio impact (test quality). Quick to implement. |
| **7** | **B-2 + B-4** | 2.5 hr | Scoring integrity. 2 items, 1 PR. High learning value. |
| **8** | **B-1** | 20 min | Quick fix. Low visibility but good engineering. |
| **9** | **B-3** | 1 hr | Performance optimization. Good interview topic. |
| **10** | **B-6** | 35 min | Security hardening. Low effort. |

---

# PR Strategy

**PR 1: Security Hardening (A-1 + A-2 + A-5 + B-6)**
- RolesGuard on challenge endpoints
- JWT secret getOrThrow
- Filter public challenge list
- Estimated: ~1.5 hours

**PR 2: Infrastructure (A-3 + A-6)**
- Generate TypeORM migrations
- Add standalone output to next.config
- Estimated: ~1.5 hours

**PR 3: Auth Flow (A-4)**
- Fix refresh token cookie flow
- Install cookie-parser
- Estimated: ~1.75 hours

**PR 4: Scoring & Performance (B-1 + B-2 + B-3 + B-4)**
- Fix cleanupExpired
- Server-side timeTaken
- Fix leaderboard N+1
- Align scoring with spec
- Estimated: ~4.5 hours

**PR 5: Test Quality (B-5)**
- Replace placeholder tests
- Estimated: ~55 min

---

# Risk Assessment

| Risk Level | Items | Mitigation |
|------------|-------|------------|
| **Low** | A-1, A-2, A-3, A-5, A-6, B-1, B-3, B-5, B-6 | Follow existing patterns, run existing tests |
| **Medium** | A-4, B-2, B-4 | Requires understanding security properties, API contract changes |

---

# Success Criteria

After completing all 12 items:

1. **App starts against fresh database** ✓ (A-3)
2. **Auth flow works end-to-end** ✓ (A-4)
3. **Admin endpoints require ADMIN role** ✓ (A-1, A-2)
4. **JWT secret fails fast if missing** ✓ (A-5)
5. **Web Docker build succeeds** ✓ (A-6)
6. **Scoring is server-authoritative** ✓ (B-2, B-4)
7. **Leaderboard performs well** ✓ (B-3)
8. **Session cleanup works** ✓ (B-1)
9. **All tests are meaningful** ✓ (B-5)
10. **Public API doesn't leak internal state** ✓ (B-6)

---

*Generated by Geewoni — 2026-08-02*
