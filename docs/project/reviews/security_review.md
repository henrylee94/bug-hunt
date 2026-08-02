# Security Review — Bug Hunt API

**Reviewer:** Security Specialist (Automated)
**Date:** 2026-08-02
**Scope:** `apps/api/src/auth/`, guards, audit, admin, main.ts, .env.example, docker-compose.yml
**Framework:** OWASP Top 10 (2021), spec §13 Security Baseline

---

## Score: 5/10

The application demonstrates awareness of security fundamentals — bcrypt hashing, refresh token rotation with family-based reuse detection, strict DTO validation with whitelisting, helmet headers, body size limits, and structured error envelopes. However, critical authorization gaps allow privilege escalation, the refresh token cookie flow is broken, rate limiting is decorative, and several OWASP categories have gaps.

---

## Findings

### Finding 1: Privilege Escalation — Any User Can Perform Admin Actions

- **Severity:** Critical
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 124–182
  ```typescript
  @Post(':id/review')
  @UseGuards(JwtAuthGuard)  // ← no role check
  async review(@Param('id') id: string, @Body() dto: ReviewChallengeDto, @CurrentUser() user: JwtUser) {
    return this.challengesService.review(id, dto.action, user.id, dto.feedback);
  }

  @Post(':id/schedule')
  @UseGuards(JwtAuthGuard)  // ← no role check
  async schedule(...) { ... }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard)  // ← no role check
  async publish(...) { ... }

  @Post(':id/archive')
  @UseGuards(JwtAuthGuard)  // ← no role check
  async archive(...) { ... }
  ```
- **Reason:** OWASP A01:2021 (Broken Access Control). Any authenticated MEMBER can approve, reject, schedule, publish, or archive challenges. This bypasses the entire editorial workflow and allows publishing unreviewed content. The `RolesGuard` and `@Roles('ADMIN')` decorator exist but are not applied.
- **Recommendation:**
  ```typescript
  @Post(':id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async review(...) { ... }
  ```
  Apply the same to schedule, publish, archive, and create (EDITOR+ADMIN).

### Finding 2: Privilege Escalation — Any User Can Create Challenges

- **Severity:** Critical
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 72–82
  ```typescript
  @Post()
  @UseGuards(JwtAuthGuard)  // ← no EDITOR/ADMIN role check
  async create(@Body() dto: CreateChallengeDto, @CurrentUser() user: JwtUser) {
    const challenge = await this.challengesService.create(dto, user.id);
    return { data: challenge };
  }
  ```
- **Reason:** OWASP A01:2021. The spec requires EDITOR or ADMIN role for challenge creation (§4.6). Any MEMBER can create challenges, bypassing the content workflow.
- **Recommendation:** Add `@UseGuards(RolesGuard)` with `@Roles('EDITOR', 'ADMIN')`.

### Finding 3: Insecure JWT Secret Fallback

- **Severity:** High
- **Evidence:** `apps/api/src/auth/auth.module.ts` line 18
  ```typescript
  secret: config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me'
  ```
  `apps/api/src/auth/strategies/jwt.strategy.ts` line 25
  ```typescript
  secretOrKey: config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me'
  ```
  `docker-compose.yml` line 67
  ```yaml
  JWT_ACCESS_SECRET: ${JWT_ACCESS_SECRET:-change-me-in-production}
  ```
- **Reason:** OWASP A02:2021 (Cryptographic Failures). If the environment variable is missing, the app silently uses a publicly known secret. The Docker Compose default is `change-me-in-production`. Anyone with this secret can forge valid JWTs for any user, including ADMIN.
- **Recommendation:** Fail fast on startup if secret is missing or is the default value:
  ```typescript
  const secret = config.getOrThrow<string>('jwt.accessSecret');
  if (secret.includes('change-me') || secret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must be a strong random string');
  }
  ```

### Finding 4: Refresh Token Cookie Never Set — Broken Auth Flow

- **Severity:** High
- **Evidence:** `apps/api/src/auth/auth.controller.ts` lines 41–60
  ```typescript
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) _res: Response,
  ): Promise<ApiEnvelope<AuthLoginResponse>> {
    const result = await this.authService.login(dto, ip, userAgent);
    return { data: { accessToken: result.accessToken, user: result.user } };
    // ↑ No cookie set
  }
  ```
  But refresh expects it: line 72
  ```typescript
  const refreshToken = (req.cookies as Record<string, string>)?.['refresh_token'] ?? '';
  ```
- **Reason:** OWASP A07:2021 (Identification and Authentication Failures). The refresh token is generated server-side but never delivered to the client. The refresh endpoint reads from a cookie that doesn't exist. This means: (1) clients cannot refresh expired access tokens, and (2) if someone manually sets the cookie, the refresh flow works — but the intended HttpOnly secure delivery is missing.
- **Recommendation:**
  ```typescript
  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: refreshExpiresInMs,
  });
  ```

### Finding 5: No Rate Limiting Enforcement — Brute Force Protection Ineffective

- **Severity:** High
- **Evidence:** `apps/api/src/auth/auth.controller.ts` lines 32, 42
  ```typescript
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })  // register
  @Throttle({ default: { limit: 5, ttl: 60_000 } })      // login
  ```
  `apps/api/src/rate-limit/rate-limit.module.ts` — module exists but no `ThrottlerGuard` is applied globally or per-route.
- **Reason:** OWASP A07:2021. The `@Throttle` decorators are inert without `ThrottlerGuard`. An attacker can brute-force login attempts at unlimited speed. The custom `RATE_LIMITS` constants in `rate-limit.constants.ts` are defined but never wired to any guard.
- **Recommendation:** Apply `ThrottlerGuard` globally in `main.ts`:
  ```typescript
  app.useGlobalGuards(new ThrottlerGuard(/* ... */));
  ```
  Or create a custom guard that reads `@Throttle` metadata and enforces limits.

### Finding 6: Challenge List Exposes Internal States to Unauthenticated Users

- **Severity:** Medium
- **Evidence:** `apps/api/src/challenges/challenges.controller.ts` lines 39–56
  ```typescript
  @Get()
  @ApiOperation({ summary: 'List challenges with filters and pagination' })
  async findAll(@Query() query: ListChallengesDto) { ... }
  ```
  `ListChallengesDto` accepts any `ChallengeState` including `DRAFT`, `IN_REVIEW`, `REJECTED`.
- **Reason:** OWASP A01:2021. Unauthenticated users can enumerate draft and in-review challenges by querying `state=DRAFT`. The spec says "drafts inaccessible publicly" (§9). This leaks unpublished content and internal editorial state.
- **Recommendation:** Without authentication, force `state=PUBLISHED` filter. Only authenticated EDITOR/ADMIN can query other states.

### Finding 7: Client-Controlled Score Input

- **Severity:** Medium
- **Evidence:** `apps/api/src/attempts/dto/submit-attempt.dto.ts` lines 17–22
  ```typescript
  @IsInt()
  @Min(0)
  @Max(3600)
  timeTaken!: number;
  ```
  Used directly in scoring: `apps/api/src/scoring/scoring.service.ts`
- **Reason:** OWASP A03:2021 (Injection — data integrity). The spec says "no client-submitted score" and "timestamp and score generated server-side" (§9). While the client doesn't submit a raw score, submitting `timeTaken: 0` guarantees maximum time bonus. This is functionally equivalent to score manipulation.
- **Recommendation:** Compute time server-side from attempt creation timestamp.

### Finding 8: Docker Compose Exposes Database and Redis Ports

- **Severity:** Medium
- **Evidence:** `docker-compose.yml` lines 8–9, 28–29
  ```yaml
  postgres:
    ports:
      - "5432:5432"
  redis:
    ports:
      - "6379:6379"
  ```
- **Reason:** OWASP A05:2021 (Security Misconfiguration). Exposing PostgreSQL and Redis to the host network allows any process on the machine (or network, if not firewalled) to connect directly. Redis has no authentication configured. In production, these should only be accessible via the Docker internal network.
- **Recommendation:** Remove `ports` from postgres and redis services. Services connect via internal DNS (`postgres:5432`, `redis:6379`). If host access is needed for development, use `127.0.0.1:5432:5432` binding.

### Finding 9: No CSRF Protection for Cookie-Based Auth

- **Severity:** Medium
- **Evidence:** `apps/api/src/main.ts` — no CSRF middleware. `apps/api/src/auth/auth.controller.ts` — refresh and logout read from cookies.
- **Reason:** OWASP A01:2021. If the refresh token is delivered via HttpOnly cookie (as intended), the refresh and logout endpoints are vulnerable to CSRF. An attacker could trigger token refresh or logout from a malicious page. The `sameSite: 'strict'` cookie attribute mitigates this for modern browsers, but defense-in-depth requires explicit CSRF tokens for state-changing cookie-authenticated endpoints.
- **Recommendation:** Set `sameSite: 'strict'` on all auth cookies (minimum). For defense-in-depth, add a CSRF double-submit cookie pattern for the refresh endpoint.

### Finding 10: Missing Password and Account Security Features

- **Severity:** Medium
- **Evidence:** `apps/api/src/auth/auth.service.ts` — no password reset flow. `apps/api/src/auth/auth.controller.ts` — no forgot-password or reset-password endpoints. `apps/api/src/auth/dto/register.dto.ts` — only `@MinLength(8)` for password.
- **Reason:** OWASP A07:2021. The spec requires forgot password, reset password, email verification state, and session revocation after reset (§4.3, §8). None of these are implemented. Password policy is minimal — no complexity requirements.
- **Recommendation:** Implement password reset with expiring single-use tokens. Add password complexity validation (or at least check against common passwords). Implement email verification flow.

### Finding 11: Audit Log Missing Before/After State on Interceptor

- **Severity:** Medium
- **Evidence:** `apps/api/src/audit/audit.interceptor.ts` lines 61–77
  ```typescript
  this.auditService.logAction({
    actorId: user?.id ?? null,
    action,
    entityType,
    entityId: resourceId,
    before: null,  // ← never captured
    after: null,   // ← never captured
    ipAddress: ip,
    userAgent,
  }).catch(() => {});
  ```
- **Reason:** OWASP A09:2021 (Security Logging and Monitoring Failures). The spec requires audit logs for role changes, publish/unpublish, suspension, etc. with before/after state (§13). The interceptor fires on all mutations but captures no state. The `.catch(() => {})` silently swallows audit failures.
- **Recommendation:** Capture before state before the handler executes and after state from the response. Log audit failures instead of silently swallowing them.

### Finding 12: `ipAddress` Column Too Short for IPv6

- **Severity:** Low
- **Evidence:** `apps/api/src/audit/entities/audit-log.entity.ts` line 37
  ```typescript
  @Column({ type: 'varchar', length: 45, nullable: true, name: 'ip_address' })
  ipAddress!: string | null;
  ```
- **Reason:** While 45 characters accommodates IPv6 (max 39 chars for standard notation), the `x-forwarded-for` header in the interceptor can contain multiple IPs: `"203.0.113.50, 70.41.3.18, 150.172.238.178"`. This can exceed 45 characters when behind multiple proxies.
- **Recommendation:** Store only the first (client) IP after parsing. Or increase column length to 512 for raw forwarded-for headers.

### Finding 13: User Suspension Not Implemented

- **Severity:** Low
- **Evidence:** `apps/api/src/users/entities/user.entity.ts` — no suspension fields. `apps/api/src/admin/admin.controller.ts` — no suspend endpoint. `apps/api/src/auth/auth.service.ts` — login doesn't check suspension.
- **Reason:** OWASP A01:2021. The spec requires user suspension capability (§4.6) and suspension audit events (§13). Without this, admins cannot disable abusive accounts.
- **Recommendation:** Add `suspendedAt`, `suspendedReason` to User entity. Add suspend endpoint. Check in login: `if (user.suspendedAt) throw new ForbiddenException('Account suspended')`.

### Finding 14: No `trust proxy` Configuration

- **Severity:** Low
- **Evidence:** `apps/api/src/main.ts` — no `app.set('trust proxy', ...)` call.
- **Reason:** If deployed behind a reverse proxy (nginx, load balancer), `req.ip` will always return the proxy's IP. Rate limiting by IP will treat all users as one. The `x-forwarded-for` header parsing in the audit interceptor handles this manually, but other parts of the app use `req.ip`.
- **Recommendation:** Set `app.set('trust proxy', 1)` when behind a proxy. Document the deployment topology.

### Finding 15: Sensitive Data in Error Messages

- **Severity:** Info
- **Evidence:** `apps/api/src/auth/auth.service.ts` lines 29, 63
  ```typescript
  throw new ConflictException('Email already registered');
  throw new ForbiddenException('Email not verified. Please check your inbox.');
  ```
- **Reason:** OWASP A04:2021 (Insecure Design). The "Email already registered" message allows user enumeration — an attacker can determine which emails have accounts. The "Email not verified" message confirms the email exists but isn't verified.
- **Recommendation:** For registration, use a generic message: "If this email is not already registered, a verification email will be sent." For login, use "Invalid credentials" for all failure cases (which is already done for wrong password — but not for unverified email).

### Finding 16: Missing Security Headers Beyond Helmet

- **Severity:** Info
- **Evidence:** `apps/api/src/main.ts` line 21
  ```typescript
  app.use(helmet());
  ```
- **Reason:** Helmet provides good defaults (X-Content-Type-Options, X-Frame-Options, etc.) but doesn't set `Content-Security-Policy` or `Permissions-Policy` by default. For a game application serving user-generated code snippets, CSP is important to prevent XSS via challenge content.
- **Recommendation:** Configure helmet with explicit CSP directives:
  ```typescript
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  }));
  ```

---

## OWASP Top 10 Coverage

| OWASP Category | Status | Notes |
|---|---|---|
| A01: Broken Access Control | ❌ | Admin endpoints unprotected, challenge states leaked |
| A02: Cryptographic Failures | ⚠️ | Bcrypt good, but JWT secret fallback dangerous |
| A03: Injection | ✅ | TypeORM parameterized queries, DTO whitelisting |
| A04: Insecure Design | ⚠️ | User enumeration in registration, client-trusted time |
| A05: Security Misconfiguration | ⚠️ | Docker ports exposed, no trust proxy, hardcoded defaults |
| A06: Vulnerable Components | ℹ️ | Not reviewed (dependency audit needed) |
| A07: Auth Failures | ❌ | No rate limiting, no password reset, broken cookie flow |
| A08: Data Integrity Failures | ⚠️ | Client-controlled timeTaken, no integrity on scoring |
| A09: Logging/Monitoring Failures | ⚠️ | Audit structure exists but captures no state, silent failures |
| A10: SSRF | ✅ | No outbound requests from user input |

---

## Summary

**Strengths:**
- Bcrypt password hashing with configurable rounds
- Refresh token rotation with family-based reuse detection
- Token hashing (SHA-256) before storage
- Strict DTO validation with `whitelist: true`, `forbidNonWhitelisted: true`
- Helmet security headers
- Body size limits (1MB)
- Structured error envelope that doesn't leak stack traces in production
- Attempt ownership guard with admin bypass
- Challenge author guard with state check
- Audit log infrastructure with append-only design

**Weaknesses:**
- Critical authorization gaps on admin endpoints (any user can publish/review)
- Broken refresh token cookie delivery
- Ineffective rate limiting (decorators without guards)
- Client-trusted scoring input
- Hardcoded JWT secret fallbacks
- Missing password reset, email verification, user suspension
- Audit interceptor captures no before/after state
- Docker Compose exposes database ports

---

## Recommendations (Prioritized)

1. **[Critical]** Add `RolesGuard` + `@Roles('ADMIN')` to all admin-only challenge endpoints (review, schedule, publish, archive)
2. **[Critical]** Add `RolesGuard` + `@Roles('EDITOR', 'ADMIN')` to challenge create
3. **[High]** Set refresh token as `HttpOnly`, `Secure`, `SameSite=strict` cookie in login and refresh handlers
4. **[High]** Use `config.getOrThrow('jwt.accessSecret')` and fail on startup if secret is weak/missing
5. **[High]** Wire `ThrottlerGuard` to enforce `@Throttle` decorators (login brute-force protection)
6. **[High]** Compute `timeTaken` server-side; remove from client DTO
7. **[Medium]** Filter public challenge list to `PUBLISHED` only for unauthenticated users
8. **[Medium]** Remove `ports` from docker-compose postgres/redis (or bind to 127.0.0.1)
9. **[Medium]** Implement password reset with expiring tokens and email verification flow
10. **[Medium]** Add user suspension fields, endpoint, and login check
11. **[Medium]** Capture before/after state in audit interceptor; don't silently swallow failures
12. **[Low]** Set `trust proxy` for deployment behind reverse proxy
13. **[Low]** Use generic messages for registration to prevent user enumeration
14. **[Low]** Configure explicit CSP directives in helmet
15. **[Info]** Run `npm audit` / `pnpm audit` for vulnerable dependency scan
