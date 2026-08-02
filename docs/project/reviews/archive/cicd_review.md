# CI/CD Review

## Score: 4/10

Reviewed: `.github/workflows/ci.yml`, `.github/` (all files), `apps/api/Dockerfile`, `apps/worker/Dockerfile`, `apps/web/Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example`, `turbo.json`

---

## Findings

### Finding 1: No Dependabot Configuration

- **Severity:** High
- **Evidence:** No `.github/dependabot.yml` found. Zero files matching `dependabot*` in the project.
- **Reason:** Dependencies (NestJS, Next.js, React 19, TypeORM, vitest, etc.) will accumulate vulnerabilities silently. No automated PRs for security patches. The project uses 15+ direct dependencies across 3 apps — manual dependency management is unsustainable.
- **Recommendation:** Create `.github/dependabot.yml`:
  ```yaml
  version: 2
  updates:
    - package-ecosystem: npm
      directory: /
      schedule: { interval: weekly }
      open-pull-requests-limit: 10
    - package-ecosystem: docker
      directory: /apps/api
      schedule: { interval: weekly }
    - package-ecosystem: docker
      directory: /apps/worker
      schedule: { interval: weekly }
    - package-ecosystem: github-actions
      directory: /
      schedule: { interval: weekly }
  ```

### Finding 2: No CodeQL / Security Scanning

- **Severity:** High
- **Evidence:** Only one workflow file exists: `.github/workflows/ci.yml`. No `codeql.yml`, no `security.yml`, no SAST configuration.
- **Reason:** The API handles authentication, JWT tokens, password hashing, and admin operations. Without static analysis, common vulnerabilities (SQL injection, prototype pollution, insecure JWT handling) go undetected.
- **Recommendation:** Add `.github/workflows/codeql.yml`:
  ```yaml
  name: CodeQL
  on:
    push: { branches: [main] }
    pull_request: { branches: [main] }
    schedule: [{ cron: '0 6 * * 1' }]  # Weekly Monday 6am
  jobs:
    analyze:
      runs-on: ubuntu-latest
      strategy: { matrix: { language: [javascript-typescript] } }
      steps:
        - uses: actions/checkout@v4
        - uses: github/codeql-action/init@v3
        - uses: github/codeql-action/analyze@v3
  ```

### Finding 3: No Changesets Configuration Despite ADR-009

- **Severity:** High
- **Evidence:** ADR-009 (`docs/adr/ADR-009-changesets-release-model.md`) mandates Changesets for package versioning. No `.changeset/` directory found. No changeset GitHub Action in CI. Status says "Initialize Changesets in Phase 7" but Phase 7 deliverables should include the config.
- **Reason:** Without changesets, there's no automated versioning, no changelog generation, and no release process. The ADR is accepted but not implemented.
- **Recommendation:** Initialize changesets:
  ```bash
  pnpm changeset init
  ```
  Add to CI workflow:
  ```yaml
  changeset:
    name: Changeset Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: changesets/action@v1
        with:
          version: pnpm changeset version
          publish: pnpm changeset publish
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
  ```

### Finding 4: No PR Template or Issue Templates

- **Severity:** Medium
- **Evidence:** `.github/` contains only `workflows/ci.yml`. No `PULL_REQUEST_TEMPLATE.md`, no `ISSUE_TEMPLATE/` directory.
- **Reason:** PRs have no consistent structure. Reviewers don't know what to check. Issues lack categorization. For a team project, this leads to inconsistent quality.
- **Recommendation:** Create:
  - `.github/PULL_REQUEST_TEMPLATE.md` with sections: Summary, Changes, Testing, Checklist
  - `.github/ISSUE_TEMPLATE/bug_report.md` with severity, steps to reproduce, expected vs actual
  - `.github/ISSUE_TEMPLATE/feature_request.md` with motivation, proposed solution, alternatives

### Finding 5: No CODEOWNERS File

- **Severity:** Medium
- **Evidence:** No `.github/CODEOWNERS` file found.
- **Reason:** No automatic reviewer assignment. PRs can be merged without domain-expert review. For a monorepo with API, worker, web, and shared packages, ownership boundaries matter.
- **Recommendation:** Create `.github/CODEOWNERS`:
  ```
  /apps/api/          @backend-team
  /apps/worker/       @backend-team
  /apps/web/          @frontend-team
  /packages/          @platform-team
  /.github/           @devops-team
  /docs/              @tech-writers
  ```

### Finding 6: CI Jobs Duplicate pnpm Install — No Shared Cache

- **Severity:** Medium
- **Evidence:** `ci.yml` lines 26-33 (lint), 49-56 (typecheck), 72-79 (test), 95-102 (build) — each job independently runs:
  ```yaml
  - uses: actions/cache@v4
    with:
      path: |
        node_modules
        apps/*/node_modules
        packages/*/node_modules
      key: ${{ runner.os }}-pnpm-${{ hashFiles('pnpm-lock.yaml') }}
  - run: pnpm install --frozen-lockfile
  ```
- **Reason:** 4 jobs × pnpm install = 4× network + 4× disk + 4× time. The cache key is the same across all jobs, so the first to finish populates it, but the others still run install (cache restore isn't instant). Also, caching `node_modules` is fragile — pnpm's content-addressable store (`node_modules/.pnpm`) should be cached instead.
- **Recommendation:** Use pnpm's built-in store caching:
  ```yaml
  - uses: pnpm/action-setup@v4
    with: { version: 9 }
  - run: pnpm install --frozen-lockfile
    env:
      STORE_PATH: ${{ runner.temp }}/pnpm-store
  ```
  Or better: use a reusable workflow or composite action to avoid duplication.

### Finding 7: No Turbo Cache in CI

- **Severity:** Medium
- **Evidence:** `turbo.json` defines caching for `build`, `lint`, `typecheck`, `test` tasks. CI doesn't use `--cache-dir` or remote caching. Each CI run rebuilds everything from scratch.
- **Reason:** Turborepo's main value is caching — if a package hasn't changed, skip its build/lint/test. Without remote cache, CI always does full rebuilds. For a monorepo, this wastes significant time.
- **Recommendation:** Add Turbo remote caching (Vercel or self-hosted):
  ```yaml
  env:
    TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
    TURBO_TEAM: ${{ vars.TURBO_TEAM }}
  ```
  Or at minimum, use `actions/cache` for `.turbo/` directory.

### Finding 8: Docker Build Doesn't Push Images

- **Severity:** Medium
- **Evidence:** `ci.yml` lines 118-125:
  ```yaml
  - uses: docker/build-push-action@v6
    with:
      push: false
      tags: bughunt/${{ matrix.service }}:latest
  ```
- **Reason:** Docker images are built but never pushed. The `push: false` means CI validates the Dockerfile works but doesn't produce deployable artifacts. There's no deployment pipeline.
- **Recommendation:** Add container registry (GHCR, ECR, or Docker Hub). Configure secrets for registry auth. Set `push: true` on main branch. Tag with SHA + `latest`. Add deployment step (or separate deploy workflow).

### Finding 9: Docker Build Matrix Missing Web App

- **Severity:** Medium
- **Evidence:** `ci.yml` line 113:
  ```yaml
  strategy:
    matrix:
      service: [api, worker]
  ```
  `apps/web/Dockerfile` exists but isn't in the matrix.
- **Reason:** The web app Docker image is never built in CI. If the Dockerfile breaks (e.g., missing `output: 'standalone'` in next.config.ts), CI won't catch it.
- **Recommendation:** Add `web` to the matrix:
  ```yaml
  strategy:
    matrix:
      service: [api, worker, web]
  ```

### Finding 10: Dockerfiles Are Well-Structured

- **Severity:** Info (positive)
- **Evidence:** All 3 Dockerfiles (`apps/api/Dockerfile`, `apps/worker/Dockerfile`, `apps/web/Dockerfile`) use:
  - Multi-stage builds (base → deps → builder → runner)
  - `node:22-alpine` for minimal image size
  - `corepack enable` for pnpm
  - `--frozen-lockfile` for reproducible installs
  - Dependency layer caching (copy package.json first, then source)
  - Production-only final stage
- **Reason:** This is Dockerfile best practice. The layer caching strategy is correct — changing source code doesn't invalidate the dependency layer.
- **Recommendation:** Minor improvements: add `USER node` in runner stage (don't run as root), add `.dockerignore` to exclude more files (already decent), consider `distroless` base for even smaller images.

### Finding 11: No Healthcheck in Worker Dockerfile

- **Severity:** Low
- **Evidence:** `apps/worker/Dockerfile` has no `HEALTHCHECK` instruction. `docker-compose.yml` line 84-106: worker service has no healthcheck either.
- **Reason:** Docker and orchestrators can't detect if the worker is healthy. If the worker process hangs, it won't be restarted automatically.
- **Recommendation:** Add a health endpoint to the worker (even a simple HTTP server on a management port) or use a file-based healthcheck:
  ```dockerfile
  HEALTHCHECK --interval=30s --timeout=5s \
    CMD node -e "process.exit(0)"
  ```

### Finding 12: No Deployment Pipeline

- **Severity:** High
- **Evidence:** No deploy workflow. No environment secrets configured. No staging/production environments. CI builds Docker images with `push: false` and stops.
- **Reason:** There's no way to deploy the application. The CI pipeline validates code quality but doesn't produce deployable artifacts or trigger deployments.
- **Recommendation:** Create `.github/workflows/deploy.yml`:
  - Trigger on main branch push (after CI passes)
  - Build and push Docker images to registry
  - Deploy to staging environment
  - Run smoke tests against staging
  - Manual approval gate for production
  - Deploy to production

### Finding 13: No Release Workflow

- **Severity:** Medium
- **Evidence:** No release workflow. ADR-009 describes a release flow with tags and publish, but no automation exists.
- **Reason:** Releases are manual. No automated changelog, no git tags, no npm publish for shared packages.
- **Recommendation:** Create `.github/workflows/release.yml`:
  - Trigger on version tags (`@bug-hunt/*@*`)
  - Build and test
  - Publish packages to npm (if applicable)
  - Create GitHub Release with changelog
  - Build and push production Docker images

### Finding 14: .env.example Is Thorough

- **Severity:** Info (positive)
- **Evidence:** `.env.example` (42 lines) documents all environment variables with sensible defaults and clear comments. Separate sections for Database, Redis, JWT, Bcrypt, API, Web, SMTP, Worker.
- **Reason:** Good developer onboarding. New contributors can `cp .env.example .env` and have a working local setup.
- **Recommendation:** Add a check in CI that validates `.env.example` stays in sync with actual config (e.g., ensure all `process.env` references have a corresponding `.env.example` entry).

### Finding 15: docker-compose.yml Is Production-Ready for Local Dev

- **Severity:** Info (positive)
- **Evidence:** `docker-compose.yml` (110 lines) includes:
  - PostgreSQL 16 with healthcheck and persistent volume
  - Redis 7 with healthcheck and persistent volume
  - MailHog for email testing
  - API service with full env config and depends_on healthchecks
  - Worker service with full env config
  - Proper service dependencies (api/worker wait for postgres + redis)
- **Reason:** Excellent local development setup. Healthchecks ensure services start in correct order. MailHog captures emails without external SMTP.
- **Recommendation:** Add the web service to docker-compose for full-stack local dev. Consider adding a `docker-compose.test.yml` for CI-specific overrides.

### Finding 16: Build Job Only Depends on Typecheck, Not Lint or Test

- **Severity:** Low
- **Evidence:** `ci.yml` line 86:
  ```yaml
  build:
    name: Build
    needs: [typecheck]
  ```
  But `docker-build` depends on all 4: `needs: [lint, typecheck, test, build]`
- **Reason:** The build job runs even if lint or tests fail. This wastes CI minutes on builds that won't be deployed (docker-build gates on everything). The build should depend on lint and test too, or at least not waste resources.
- **Recommendation:** Change to `needs: [lint, typecheck, test]` for the build job, or restructure so all quality gates run first, then build + docker-build run sequentially.

### Finding 17: No Secret Scanning or Pre-commit Hooks

- **Severity:** Medium
- **Evidence:** No `.pre-commit-config.yaml`. No `gitleaks` or `trufflehog` in CI. No `husky` setup. No `lint-staged`.
- **Reason:** Secrets (API keys, JWT secrets, DB passwords) can be committed accidentally. The `.env.example` has `change-me` placeholders, but actual `.env` files could leak.
- **Recommendation:** Add `gitleaks` scan to CI. Set up `husky` + `lint-staged` for pre-commit linting. Enable GitHub's built-in secret scanning.

---

## Summary

The CI pipeline has a solid foundation: 5 jobs (lint, typecheck, test, build, docker-build) with proper dependency ordering, concurrency control, and multi-stage Dockerfiles. However, significant gaps remain: no security scanning (CodeQL, Dependabot), no release automation (changesets configured in ADR but not implemented), no deployment pipeline, no PR/issue templates, no CODEOWNERS. CI efficiency could improve with Turbo remote caching and shared pnpm store. The Docker build is well-structured but doesn't push images and is missing the web app. The local development setup (docker-compose + .env.example) is the strongest part of the DevOps story.

## Recommendations (prioritized)

1. **Add Dependabot** — `.github/dependabot.yml` for npm, Docker, and Actions
2. **Add CodeQL scanning** — `.github/workflows/codeql.yml` on push + weekly schedule
3. **Initialize Changesets** — implement ADR-009, add changeset check to CI
4. **Add PR + issue templates** — `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/`
5. **Add web to Docker build matrix** — `service: [api, worker, web]`
6. **Enable Turbo remote caching** — save CI time on unchanged packages
7. **Fix pnpm cache strategy** — cache pnpm store, not node_modules
8. **Create deployment pipeline** — push images to registry, deploy to staging
9. **Create release workflow** — tag-based releases with changelog
10. **Add secret scanning** — gitleaks in CI, husky + lint-staged locally
11. **Add CODEOWNERS** — automatic reviewer assignment
12. **Build job dependency fix** — depend on lint + test, not just typecheck
13. **Docker security** — add `USER node` to runner stages, healthcheck for worker
