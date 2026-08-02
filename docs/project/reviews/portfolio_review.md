# Portfolio Review — Bug Hunt

**Reviewer:** Multi-persona review (Recruiter, Senior Backend Engineer, Principal Engineer, Engineering Manager)
**Date:** 2026-08-02
**Repository:** henrylee94/bug-hunt

---

## Score: 7/10

---

## Recruiter Perspective

**Would you interview Henry?** YES

**Would you approve this repository?** YES, with reservations

### Strengths
1. **README is top-tier.** ASCII architecture diagram, tech stack badges, demo accounts, quick-start guide, project structure. This is better than 90% of portfolio READMEs.
2. **Professional presentation.** CONTRIBUTING.md, LICENSE, .env.example, Docker Compose — signals someone who cares about developer experience.
3. **Clear tech stack.** TypeScript, NestJS, Next.js, PostgreSQL, Redis, Docker — modern, industry-relevant stack.

### Weaknesses
1. **No live demo.** A recruiter will not run Docker Compose. They'll glance at the README, maybe look at the code, and move on. Without a deployed demo, the project is invisible.
2. **No screenshots or GIFs.** The README describes the app but doesn't show it. Visual proof matters.
3. **Frontend doesn't exist.** If they click through to `apps/web/`, they'll find 3 files. This undermines the "full-stack" narrative.

### Missing Pieces
- Deployed demo (Vercel/Railway/Fly.io)
- Screenshots in README
- At least a basic working UI

### What Would Impress More
- Live demo with real data
- Video walkthrough
- Performance benchmarks

---

## Senior Backend Engineer Perspective

**Would you interview Henry?** YES

**Would you approve this repository?** YES — the backend architecture is genuinely good

### Strengths
1. **Challenge state machine is well-designed.** `VALID_TRANSITIONS` map with 7 states, pre-publish validation. This shows understanding of domain-driven design.
2. **Auth is production-grade.** JWT rotation with family-based reuse detection, SHA-256 token hashing, HttpOnly cookies. Better than most mid-level implementations.
3. **Transactional attempt submission.** TypeORM transactions with idempotency — prevents race conditions and duplicate scoring.
4. **10 ADRs with thorough alternatives analysis.** Each decision documents what was considered and why. This is senior-level thinking.
5. **Strict DTO validation everywhere.** `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`. Injection-proof at the input layer.

### Weaknesses
1. **No E2E tests.** Auth flow is tested with mocks only. The refresh token cookie bug would be caught by a single HTTP-level test.
2. **N+1 in leaderboard.** 50 individual user queries per page. This is a pattern that should be caught in code review.
3. **Scoring deviates from spec without documentation.** Time bonus, streak bonus, difficulty multipliers — all added without updating the spec. Signals weak version discipline.
4. **`as any` everywhere in tests.** Every mock is `as any`. Type safety is defeated at the test level.

### Missing Pieces
- Integration tests with real database
- API contract tests
- Performance benchmarks
- Load testing results

### What Would Impress More
- OpenAPI-generated client SDK
- Integration test suite with Testcontainers
- Benchmarks showing p99 latency

---

## Principal Engineer Perspective

**Would you interview Henry?** YES

**Would you approve this repository?** YES WITH CONCERNS — needs security fixes before production

### Strengths
1. **Architecture is sound.** Modular monolith with clear domain boundaries. 18 NestJS modules, each with controller/service/dto/entity. Dependency direction is correct.
2. **Security awareness is high.** Helmet, body size limits, bcrypt with configurable rounds, refresh token rotation. The *intent* is security-conscious.
3. **Documentation depth is exceptional.** 42+ documentation files, 10 ADRs, architecture diagrams, ERD. Better documented than most production systems I've reviewed.
4. **Observability foundation.** Pino-based structured logging, health checks for Postgres/Redis. Foundation for production monitoring.

### Weaknesses
1. **Critical security gaps undermine the architecture.** RolesGuard exists but isn't applied. JWT secret has a fallback. Rate limiting is decorative. The gap between "security intent" and "security reality" is concerning.
2. **No migrations despite `synchronize: false`.** The app literally cannot start against a fresh database. This is a deployment blocker.
3. **Frontend is a skeleton.** For a portfolio project claiming "full-stack," having 24 lines of frontend code is misleading.
4. **Near-empty shared packages.** `ui`, `test-kit`, `api-client`, `observability` are shells. They add cognitive overhead without providing value.

### Missing Pieces
- Threat model documentation
- Security audit results
- Production deployment guide
- Runbooks for common operations

### What Would Impress More
- OWASP compliance checklist
- Chaos engineering experiments
- Cost analysis for production deployment

---

## Engineering Manager Perspective

**Would you interview Henry?** YES

**Would you approve this repository?** YES — strong signal of engineering capability

### Strengths
1. **Phase-gated delivery.** 9 phases with acceptance criteria, commit discipline, gate verification. This is how production projects should be managed.
2. **Comprehensive CI/CD.** 5 parallel GitHub Actions jobs (lint, typecheck, test, build, Docker). Real automation, not placeholder.
3. **Contributing guide is thorough.** Prerequisites, setup, code style, naming conventions, conventional commits, PR process. Team-ready.
4. **Decision log and status tracking.** DECISION_LOG.md, PROJECT_STATUS.md, MILESTONE_BACKLOG.md — project management artifacts that show process maturity.

### Weaknesses
1. **Test coverage is thin.** 5 spec files across 18 modules. 3 of 7 are placeholders. The testing strategy document is comprehensive but not implemented.
2. **No deployment pipeline.** CI builds Docker images but doesn't push them anywhere. No staging, no production, no rollback.
3. **No CODEOWNERS, PR templates, or issue templates.** The GitHub experience is incomplete.
4. **Dead code creates confusion.** `jwt.config.ts`, `LeaderboardEntry` entity — unused but present. Signals incomplete cleanup.

### Missing Pieces
- Deployment pipeline
- Monitoring/alerting setup
- Onboarding guide for new developers
- Retrospective/lessons learned document

### What Would Impress More
- Metrics dashboard (Grafana/DataDog)
- Incident response runbook
- Feature flags implementation
- A/B testing framework

---

## Summary

| Persona | Interview? | Approve? | Score |
|---------|-----------|----------|-------|
| Recruiter | YES | YES (with reservations) | 7/10 |
| Senior Backend | YES | YES | 8/10 |
| Principal Engineer | YES | YES WITH CONCERNS | 7/10 |
| Engineering Manager | YES | YES | 7/10 |

**Overall Portfolio Score: 7/10**

This is a **strong portfolio piece** that demonstrates real engineering capability. The architecture, documentation, and backend code quality are genuinely impressive. The main gap is execution completeness — the frontend doesn't exist, tests are thin, and security needs hardening. With a deployed demo, working UI, and the security fixes from the remediation backlog, this would be a **9/10 portfolio piece**.

---

## Top Improvements to Make It Portfolio-Ready

1. **Deploy a live demo.** Railway, Fly.io, or Vercel. This is the single highest-ROI improvement.
2. **Add screenshots/GIFs to README.** Visual proof the app works.
3. **Fix the 2 critical security issues.** RolesGuard application + refresh token cookie. 1.5 hours total.
4. **Build a minimal working UI.** Even just auth + challenge list + attempt flow. 2-3 days.
5. **Add integration tests for auth flow.** One Testcontainers test that exercises register → login → refresh → logout. 3 hours.
6. **Generate database migrations.** 1 hour to make the app actually deployable.
7. **Remove placeholder tests.** Replace `expect(true).toBe(true)` with real assertions. 2 hours.
8. **Add Dependabot + CodeQL.** 30 minutes for automated security scanning.
9. **Create SECURITY.md.** 15 minutes to fix the broken README link.
10. **Add `output: 'standalone'` to next.config.ts.** 5 minutes to fix the Dockerfile.

---

*Generated by Chief Reviewer — 2026-08-02*
