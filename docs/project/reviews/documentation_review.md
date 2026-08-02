# Documentation Review — Bug Hunt

**Reviewer:** Technical Writer Agent
**Date:** 2026-08-02
**Scope:** All documentation files in `docs/`, `README.md`, `CONTRIBUTING.md`
**Project Phase:** Phase 0 (Decisions & Architecture)

---

## Score: 7.5/10

The documentation corpus is impressively thorough for a Phase 0 deliverable. Architecture docs are detailed, ADRs are well-structured, and the README is production-quality. However, several internal inconsistencies, a broken reference, and an empty critical file dock points.

---

## Findings

### Finding 1: PROJECT_STATUS.md is Empty

- **Severity:** Critical
- **Evidence:** `docs/project/PROJECT_STATUS.md` — file exists but contains 0 bytes
- **Reason:** This is the single source of truth for "where are we now?" Every contributor, reviewer, and tool needs this file. An empty PROJECT_STATUS.md means nobody can determine project phase without reading other files and inferring.
- **Recommendation:** Populate with current phase, key milestones completed, blocking issues, and next actions. Model after `DECISION_LOG.md` which is well-maintained.

### Finding 2: SameSite Cookie Value Inconsistent Within ADR-003

- **Severity:** High
- **Evidence:** `docs/adr/ADR-003-authentication-session-model.md`:
  - Line 20 (token table): `SameSite=Strict`
  - Line 53 (CSRF analysis): `**Decision: SameSite=Lax**`
  - Line 57: "`SameSite=Lax` chosen over `Strict` because `Strict` breaks OAuth redirects"
- **Reason:** The token design table contradicts the actual decision made in the same document. A developer copying from the table would implement the wrong cookie attribute. The architecture doc `authentication-flow.md` correctly says `SameSite=Lax` throughout.
- **Recommendation:** Change line 20 from `SameSite=Strict` to `SameSite=Lax` to match the decision section and the architecture doc.

### Finding 3: Chinese Characters in English Documentation

- **Severity:** Medium
- **Evidence:** `docs/adr/ADR-003-authentication-session-model.md`, line 20: `Session续期` (Purpose column for refresh token)
- **Reason:** All other documentation is in English. A Chinese phrase in the middle of an English table breaks consistency and will confuse non-Chinese-reading contributors.
- **Recommendation:** Replace `Session续期` with `Session renewal` or `Token refresh`.

### Finding 4: Duplicate dependency-versions.md — One Empty

- **Severity:** High
- **Evidence:**
  - `docs/adr/dependency-versions.md` — 3.3K, fully populated with all dependency tables
  - `docs/engineering-standards/dependency-versions.md` — 0 bytes, empty file
- **Reason:** Two files with the same name in different directories, one empty. Contributors won't know which is canonical. The engineering-standards location is arguably more appropriate for an operational reference doc (ADRs are for decisions, not reference tables).
- **Recommendation:** Keep one canonical location. Either move the content to `docs/engineering-standards/` and delete the ADR copy, or delete the empty engineering-standards copy and add a cross-reference. Update any links accordingly.

### Finding 5: SECURITY.md Referenced but Missing

- **Severity:** Medium
- **Evidence:** `README.md` line ~215: `See [SECURITY.md](SECURITY.md) for vulnerability reporting and security policies.` — `SECURITY.md` does not exist in the repository root.
- **Reason:** Broken link in the README. Contributors or security researchers clicking this link will get a 404.
- **Recommendation:** Create a minimal `SECURITY.md` with vulnerability reporting instructions (email, PGP key, responsible disclosure timeline), or remove the link until it's written.

### Finding 6: docs/product/ Directory is Empty

- **Severity:** Medium
- **Evidence:** `docs/product/` exists but contains no files.
- **Reason:** An empty directory with a meaningful name suggests planned but unwritten content. Product requirements, user personas, or spec excerpts would live here. Without them, new contributors have no single entry point for "what should this product do?"
- **Recommendation:** Either populate with product spec/user stories, or remove the directory until content is ready. An empty directory is worse than no directory.

### Finding 7: Architecture Docs Exceed Task Scope — But No Index

- **Severity:** Medium
- **Evidence:** `docs/architecture/` contains 15 files. The README links to 9 of them. Missing from README links:
  - `component-states.md`
  - `containers.md`
  - `modules.md`
  - `responsive-design.md`
  - `system-context.md`
  - `wireframes.md`
- **Reason:** Six architecture documents exist but aren't discoverable from the README. Contributors reading the README's "Architecture Documentation" section will miss these. The `containers.md` and `modules.md` files are particularly important for understanding the system.
- **Recommendation:** Add all architecture docs to the README's architecture links section. Alternatively, create an `docs/architecture/INDEX.md` that lists all files with one-line descriptions.

### Finding 8: README Module Map Doesn't Match Actual Module List

- **Severity:** Medium
- **Evidence:** README `apps/api/src/` tree lists modules: `auth/`, `users/`, `challenges/`, `attempts/`, `scoring/`, `streaks/`, `leaderboard/`, `badges/`, `profile/`, `reports/`, `audit/`, `admin/`, `notifications/`, `health/`, `rate-limit/`. Architecture `overview.md` Module Map lists: `auth/`, `users/`, `sessions/`, `challenges/`, `attempts/`, `leaderboards/`, `badges/`, `reports/`, `notifications/`, `audit/`, `admin/`, `health/`. Differences: README has `scoring/`, `streaks/`, `profile/`, `rate-limit/` which overview.md doesn't. Overview.md has `sessions/` which README doesn't.
- **Reason:** Two authoritative sources disagree on what modules exist. This will confuse developers trying to find code.
- **Recommendation:** Reconcile both lists. The actual codebase (once built) should be the source of truth; until then, pick one canonical list and reference it from the other doc.

### Finding 9: ERD Excellent but No Narrative Explanation

- **Severity:** Low
- **Evidence:** `docs/architecture/erd.md` — 309 lines of Mermaid ERD, constraints, and indexes. No introductory paragraph explaining the domain model or design rationale.
- **Reason:** A developer new to the project sees 20+ entities with no context for why they exist or how they relate to the game mechanics. The Mermaid diagram is technically correct but not self-documenting.
- **Recommendation:** Add a 10–15 line introduction explaining the core domain concepts (User plays Challenge via Attempt, Challenge has Revisions, etc.) before the Mermaid block.

### Finding 10: ADRs Consistently Excellent

- **Severity:** Info
- **Evidence:** All 10 ADRs (`ADR-001` through `ADR-010`) follow the Status → Context → Decision → Alternatives → Consequences → Follow-up structure. Each includes a comparison table, explicit trade-offs, and actionable follow-up items. Sizes range from 1.6K to 4.3K — appropriate depth.
- **Reason:** This is the strongest part of the documentation. ADR-003 (Auth) is particularly thorough with its rate limiting tiers, CSRF analysis, and guest play security section. ADR-008 (AI Policy) is a standout for portfolio credibility.
- **Recommendation:** Maintain this standard. No changes needed.

### Finding 11: Testing Strategy is Actionable and Specific

- **Severity:** Info
- **Evidence:** `docs/engineering-standards/testing-strategy.md` — includes coverage thresholds with enforcement, Testcontainers setup, fixture strategy, truncation order with actual table names, and concrete test code examples for timezone boundaries and badge race conditions.
- **Reason:** This is not generic "write tests" guidance. It specifies exact coverage percentages per layer, exact container images, and exact test patterns. A developer can implement from this spec.
- **Recommendation:** Excellent. Consider adding a "common test patterns" section as the codebase matures.

### Finding 12: DECISION_LOG is Well-Maintained

- **Severity:** Info
- **Evidence:** `docs/project/DECISION_LOG.md` — 11 entries (DEC-001 through DEC-011), each with date, status, decision, rationale, and ADR cross-reference.
- **Reason:** Serves as a quick-reference index of all decisions without reading full ADRs. The cross-references to ADRs are valuable.
- **Recommendation:** No changes needed. Continue adding entries as decisions are made.

### Finding 13: CONTRIBUTING.md is Comprehensive

- **Severity:** Info
- **Evidence:** `CONTRIBUTING.md` — 223 lines covering setup, code style, naming conventions, git workflow, conventional commits, PR process, test types, and ADR guidance. Includes specific file naming examples and branch naming patterns.
- **Reason:** A new contributor can onboard from this file alone. The PR checklist and quality gates section is particularly useful.
- **Recommendation:** No changes needed.

### Finding 14: Observability Doc Defines Metrics but No Scrape Config

- **Severity:** Low
- **Evidence:** `docs/architecture/observability.md` defines Prometheus metric names (`http_requests_total`, `auth_login_failures_total`, etc.) but doesn't specify how to scrape them (endpoint path, port, or middleware).
- **Reason:** A developer implementing metrics needs to know where to expose them. The ADR-010 mentions "Prometheus format" but neither doc specifies the `/metrics` endpoint or `prom-client` setup.
- **Recommendation:** Add a brief section on metrics exposition (e.g., `GET /metrics` on port 4000, using `@willsoto/nestjs-prometheus` or `prom-client`).

### Finding 15: No API Endpoint Reference Beyond Swagger

- **Severity:** Low
- **Evidence:** README says "The full OpenAPI specification is available at http://localhost:4000/api/docs when the API is running." No static endpoint list exists in docs.
- **Reason:** A reviewer or developer can't enumerate endpoints without running the server. The architecture docs reference specific endpoints (e.g., `POST /api/v1/challenges/{id}/attempt`) scattered across flow documents, but there's no consolidated endpoint reference.
- **Recommendation:** Either generate and commit the OpenAPI spec as a static file (`docs/api/openapi.yaml`), or create a lightweight endpoint index in `docs/api/ENDPOINTS.md`.

---

## Summary

| Category | Score | Notes |
|----------|-------|-------|
| README | 8/10 | Comprehensive, good structure, broken SECURITY.md link, missing 6 architecture doc links |
| Architecture Docs | 8/10 | 15 files, excellent depth, no index, module map inconsistency with README |
| ADRs | 9/10 | Consistently excellent format and depth, one internal inconsistency in ADR-003 |
| Engineering Standards | 7/10 | Testing strategy is great; dependency-versions duplicated (one empty) |
| Project Management Docs | 5/10 | PROJECT_STATUS.md empty, DECISION_LOG good, BLOCKERS minimal |
| Consistency | 6/10 | SameSite conflict, module map mismatch, Chinese text, duplicate files |
| Developer Guide | 8/10 | CONTRIBUTING.md is strong, setup instructions are clear |
| Completeness | 7/10 | Missing SECURITY.md, empty product docs, no static API spec |

**Overall: 7.5/10** — Strong foundation with fixable issues. The architecture and ADR work is portfolio-grade. The gaps (empty PROJECT_STATUS, inconsistencies, missing files) are Phase 0 housekeeping issues that should be resolved before Phase 1 begins.

---

## Recommendations (Prioritized)

1. **[Critical]** Populate `docs/project/PROJECT_STATUS.md` with current phase status, completed milestones, and next actions.
2. **[High]** Fix ADR-003 token table: change `SameSite=Strict` to `SameSite=Lax` and fix `Session续期` to `Session renewal`.
3. **[High]** Resolve duplicate `dependency-versions.md` — keep one canonical location, delete the empty copy.
4. **[Medium]** Create `SECURITY.md` or remove the broken link from README.
5. **[Medium]** Add all 15 architecture docs to README's architecture links section (or create an index).
6. **[Medium]** Reconcile module lists between README and `overview.md`.
7. **[Medium]** Populate or remove empty `docs/product/` directory.
8. **[Low]** Add introductory narrative to `docs/architecture/erd.md`.
9. **[Low]** Document metrics exposition endpoint in `observability.md`.
10. **[Low]** Consider generating a static OpenAPI spec file for offline reference.
