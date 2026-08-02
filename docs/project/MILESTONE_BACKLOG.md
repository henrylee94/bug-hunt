# Bug Hunt — Milestone Backlog

## Phase 0: Decisions (Current)

### P0-1: Project Setup
- [x] Create directory at Desktop/personal/bug-hunt/
- [x] Initialize Git repository
- [x] Create state files (PROJECT_STATUS, EXECUTION_STATE, DECISION_LOG, BLOCKERS)
- [x] Write LATEST path pointer

### P0-2: Architecture Decisions
- [x] ADR-001: Monorepo Tooling (Turborepo + pnpm)
- [x] ADR-002: Modular Monolith (NestJS modules)
- [x] ADR-003: Authentication & Session Model
- [x] ADR-004: OpenAPI Generated Client
- [x] ADR-005: PostgreSQL & TypeORM
- [x] ADR-006: Background Job Boundaries
- [x] ADR-007: Server-Authoritative Scoring
- [x] ADR-008: AI-Assisted Development Policy
- [x] ADR-009: Changesets & Release Model
- [x] ADR-010: Observability Baseline
- [x] Dependency versions matrix

### P0-3: Architecture Artifacts
- [x] Architecture overview (system context, containers, modules)
- [x] ERD draft (Mermaid, 20+ entities)
- [x] User flows (7 flows documented)

### P0-4: Specialist Review (pending)
- [ ] Architecture agent review
- [ ] Product/UX agent review
- [ ] Security agent review
- [ ] Testing agent review

### P0-5: Finalize
- [ ] Reconcile review findings
- [ ] Update state files
- [ ] Commit Phase 0

---

## Phase 1: Foundation

### P1-1: Monorepo Setup
- [ ] pnpm-workspace.yaml
- [ ] turbo.json pipeline config
- [ ] Root package.json
- [ ] .npmrc
- [ ] .gitignore

### P1-2: Shared Configs
- [ ] packages/typescript-config/
- [ ] packages/eslint-config/
- [ ] packages/ui/ (empty shell)

### P1-3: API Shell
- [ ] apps/api/ NestJS scaffold
- [ ] Health endpoint
- [ ] Structured logging
- [ ] Config validation
- [ ] Swagger setup

### P1-4: Web Shell
- [ ] apps/web/ Next.js scaffold
- [ ] Tailwind setup
- [ ] Theme provider
- [ ] Layout with header/footer
- [ ] API client integration

### P1-5: Worker Shell
- [ ] apps/worker/ BullMQ consumer
- [ ] Graceful shutdown
- [ ] Job type definitions

### P1-6: Docker Compose
- [ ] PostgreSQL container
- [ ] Redis container
- [ ] MailHog container
- [ ] Health checks
- [ ] Volume persistence

### P1-7: Database Foundation
- [ ] Base entity (id, createdAt, updatedAt)
- [ ] Initial migration
- [ ] Seed script structure
- [ ] Migration scripts in package.json

### P1-8: Initial CI
- [ ] .github/workflows/pull-request.yml
- [ ] Install, lint, typecheck, test, build

### P1-9: Verify
- [ ] pnpm install passes
- [ ] docker compose up works
- [ ] pnpm lint passes
- [ ] pnpm typecheck passes
- [ ] pnpm test passes
- [ ] pnpm build passes

---

## Phase 2: Auth & Permissions

### P2-1: User Domain
- [ ] User entity + migration
- [ ] UserProfile entity + migration
- [ ] UserRepository
- [ ] UserService

### P2-2: Registration
- [ ] Register endpoint + DTO
- [ ] Password hashing (argon2id)
- [ ] Email verification token
- [ ] Verification email job
- [ ] Verify endpoint

### P2-3: Login & Tokens
- [ ] Login endpoint
- [ ] JWT access token generation
- [ ] Refresh token rotation
- [ ] Session creation + hashing
- [ ] Token family tracking

### P2-4: Session Management
- [ ] Session list endpoint
- [ ] Revoke single session
- [ ] Revoke all sessions
- [ ] Cookie management
- [ ] CSRF analysis documented

### P2-5: Password Reset
- [ ] Forgot password endpoint
- [ ] Reset token generation
- [ ] Reset email job
- [ ] Reset password endpoint
- [ ] Session revocation on reset

### P2-6: Guards & Permissions
- [ ] JwtAuthGuard
- [ ] OptionalAuthGuard
- [ ] RolesGuard
- [ ] PermissionsGuard
- [ ] Role/Permission seed data

### P2-7: Auth UI
- [ ] Register page
- [ ] Login page
- [ ] Forgot password page
- [ ] Reset password page
- [ ] Email verification page
- [ ] Session management page

### P2-8: Tests & Docs
- [ ] Unit tests (token helpers, password hashing)
- [ ] Integration tests (registration, login, rotation)
- [ ] API tests (full auth flow)
- [ ] E2E test (register → verify → login)
- [ ] Security threat review

---

## Phase 3: Challenge Domain

### P3-1: Category & Tag
- [ ] Category entity + migration
- [ ] Tag entity + migration
- [ ] CRUD endpoints (admin)
- [ ] Seed data (10 categories, sample tags)

### P3-2: Challenge Core
- [ ] Challenge entity + migration
- [ ] ChallengeRevision entity + migration
- [ ] ChallengeOption entity + migration
- [ ] ChallengeCorrectedCode entity + migration
- [ ] Lifecycle state machine

### P3-3: Challenge CRUD
- [ ] Create draft endpoint (editor)
- [ ] Edit draft endpoint (editor, own only)
- [ ] List challenges endpoint (admin)
- [ ] Get challenge detail (admin)

### P3-4: Lifecycle Management
- [ ] Submit for review
- [ ] Approve/reject
- [ ] Schedule publication
- [ ] Publish (worker job)
- [ ] Unpublish/archive
- [ ] Invalid transition rejection

### P3-5: Public API
- [ ] Today's challenge endpoint
- [ ] Challenge detail (published only)
- [ ] Category list
- [ ] Tag list

### P3-6: Seeds
- [ ] 15-20 original challenges
- [ ] Cover all listed bug categories
- [ ] Mix of difficulties
- [ ] Complete with explanations

### P3-7: Tests
- [ ] Lifecycle transition tests
- [ ] Unauthorized access tests
- [ ] Revision history tests
- [ ] Scheduled publication tests
- [ ] Invalid transition rejection tests

---

## Phase 4: Attempts & Game

### P4-1: Attempt Domain
- [ ] Attempt entity + migration
- [ ] Streak entity + migration
- [ ] Score computation logic
- [ ] Streak calculation logic

### P4-2: Attempt API
- [ ] Submit attempt endpoint
- [ ] Idempotent submission
- [ ] Guest attempt (no auth)
- [ ] Authenticated attempt
- [ ] Duplicate prevention

### P4-3: Challenge UI Polish
- [ ] Syntax-highlighted code panel
- [ ] Multiple-choice selection
- [ ] Submit flow
- [ ] Result display
- [ ] Share result (spoiler-safe)
- [ ] Loading/empty/error states
- [ ] Mobile layout

### P4-4: Concurrency
- [ ] Concurrent submission tests
- [ ] Double-submit prevention
- [ ] Race condition tests

---

## Phase 5: Profile/Leaderboard/Badges

### P5-1: Profile
- [ ] Profile display
- [ ] Stats (attempts, correct, accuracy)
- [ ] Streak display
- [ ] Category breakdown
- [ ] Recent attempts
- [ ] Display name edit
- [ ] Bio edit
- [ ] Public/private toggle

### P5-2: Leaderboard
- [ ] Daily leaderboard
- [ ] Weekly leaderboard
- [ ] All-time leaderboard
- [ ] Longest streak leaderboard
- [ ] Tie-break logic
- [ ] Pagination

### P5-3: Badges
- [ ] Badge definitions (6 badges)
- [ ] Idempotent award logic
- [ ] Badge display on profile
- [ ] Badge notification

### P5-4: Tests
- [ ] Tie-break tests
- [ ] Badge idempotency tests
- [ ] Privacy enforcement tests
- [ ] Index performance review

---

## Phase 6: Reports/Audit/Admin

### P6-1: Reports
- [ ] Report entity + migration
- [ ] Create report endpoint
- [ ] Report list (admin)
- [ ] Report state machine
- [ ] Resolve/dismiss

### P6-2: Audit Log
- [ ] AuditLog entity + migration
- [ ] Audit interceptor/middleware
- [ ] Append-only enforcement
- [ ] Audit query endpoint (admin)

### P6-3: Admin Panel
- [ ] Challenge list/management UI
- [ ] Review queue UI
- [ ] Publication calendar
- [ ] Reports management UI
- [ ] Audit log viewer
- [ ] User suspension

### P6-4: Tests
- [ ] Privileged mutation audit tests
- [ ] Suspension restriction tests
- [ ] Report lifecycle tests
- [ ] Admin-only endpoint protection tests

---

## Phase 7: Engineering Quality

### P7-1: OpenAPI & Client
- [ ] Full OpenAPI spec generation
- [ ] Generated TypeScript client
- [ ] CI drift detection
- [ ] Package: @bug-hunt/api-client
- [ ] Package: @bug-hunt/contracts

### P7-2: Testing Expansion
- [ ] Contract tests
- [ ] Full E2E suite (12 scenarios from spec)
- [ ] Accessibility tests (axe)
- [ ] Performance baseline

### P7-3: Security
- [ ] CodeQL workflow
- [ ] Dependency review workflow
- [ ] Dependabot config
- [ ] Security documentation
- [ ] SECURITY.md

### P7-4: Repository Governance
- [ ] CODEOWNERS
- [ ] PR template
- [ ] Issue templates
- [ ] Pull request workflow
- [ ] Integration workflow
- [ ] E2E workflow
- [ ] CodeQL workflow
- [ ] Release workflow

### P7-5: Documentation
- [ ] Engineering standards (all 16 docs)
- [ ] Architecture docs (all 11 docs)
- [ ] Runbooks
- [ ] API documentation

---

## Phase 8: Portfolio Readiness

### P8-1: Release
- [ ] Changesets configured
- [ ] Version management working
- [ ] Changelog generation
- [ ] Release tag format

### P8-2: Production
- [ ] Production Dockerfiles
- [ ] Deployment guide
- [ ] .env.example
- [ ] Demo accounts seeded

### P8-3: Polish
- [ ] README (comprehensive)
- [ ] CONTRIBUTING.md
- [ ] LICENSE
- [ ] Screenshots/GIF plan
- [ ] Final architecture diagrams

### P8-4: Final Review
- [ ] Architecture review
- [ ] Security review
- [ ] Data/concurrency review
- [ ] Frontend/accessibility review
- [ ] Testing review
- [ ] Repository/release review
- [ ] FINAL_READINESS_REVIEW.md
