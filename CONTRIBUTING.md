# Contributing to Bug Hunt

Thank you for your interest in contributing to Bug Hunt! This document covers everything you need to get started.

## Development Setup

### Prerequisites

- **Node.js** ≥ 22 (LTS)
- **pnpm** 9 (managed via corepack)
- **Docker** & **Docker Compose**
- **Git**

### Getting Started

```bash
# Clone the repository
git clone https://github.com/henrylee94/bug-hunt.git
cd bug-hunt

# Enable corepack (if not already)
corepack enable

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env

# Start infrastructure (PostgreSQL, Redis, MailHog)
docker compose up -d

# Run database migrations and seeds
pnpm db:migrate
pnpm db:seed

# Start all services in development mode
pnpm dev
```

### Verifying Your Setup

```bash
pnpm lint          # Should pass
pnpm typecheck     # Should pass
pnpm test          # All tests should pass
pnpm build         # Should build successfully
```

## Project Structure

This is a **pnpm monorepo** managed by **Turborepo**:

```
bug-hunt/
├── apps/
│   ├── api/          # NestJS backend (port 4000)
│   ├── web/          # Next.js frontend (port 3000)
│   └── worker/       # BullMQ background worker
├── packages/
│   ├── contracts/    # Shared types, constants, error codes
│   ├── api-client/   # Generated TypeScript API client
│   ├── ui/           # Shared UI components
│   ├── observability/# Logging (Pino) & metrics
│   ├── eslint-config/# Shared ESLint rules
│   ├── typescript-config/ # Shared tsconfig presets
│   └── test-kit/     # Testing utilities
└── docs/             # Architecture, ADRs, standards
```

## Code Style

### TypeScript

- **Strict mode** enabled everywhere — no `any`, no implicit `undefined`
- Use `unknown` over `any`; narrow with type guards
- Prefer `const` assertions and literal types
- Explicit return types on exported functions
- ESM imports with `.js` extensions (Node.js resolution)

### Linting & Formatting

```bash
pnpm lint           # ESLint (errors are CI-blocking)
pnpm format         # Prettier auto-fix
pnpm format:check   # Prettier check (CI runs this)
```

- ESLint configuration: `packages/eslint-config/`
- Prettier configuration: `.prettierrc` (root)
- **Zero warnings policy**: all lint warnings must be resolved before merge

### Naming Conventions

| Kind | Convention | Example |
|------|-----------|---------|
| Files (components) | PascalCase | `ChallengeCard.tsx` |
| Files (other) | kebab-case | `challenge.service.ts` |
| Classes | PascalCase | `ChallengeService` |
| Interfaces | PascalCase, no `I` prefix | `ChallengePublic` |
| Constants | UPPER_SNAKE_CASE | `SCORE_CORRECT` |
| Variables/functions | camelCase | `getChallengeBySlug` |
| Database columns | snake_case (TypeORM handles mapping) | `created_at` |

## Git Workflow

### Branch Naming

```
feat/challenge-filters      # New feature
fix/streak-calculation       # Bug fix
docs/api-documentation       # Documentation only
refactor/extract-scoring     # Code refactoring
test/integration-attempts    # Adding tests
chore/update-dependencies    # Maintenance
```

### Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat` — New feature
- `fix` — Bug fix
- `docs` — Documentation changes
- `style` — Formatting, no code change
- `refactor` — Code refactoring
- `test` — Adding or updating tests
- `chore` — Build process, dependencies, tooling
- `perf` — Performance improvement

**Examples:**
```
feat(challenges): add difficulty filter to list endpoint
fix(scoring): correct first-attempt bonus calculation
docs(readme): update getting started instructions
test(attempts): add idempotency duplicate submission test
```

### Pull Request Process

1. **Create a feature branch** from `main`
2. **Make your changes** following code style guidelines
3. **Write/update tests** for any changed functionality
4. **Run quality gates locally:**
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build
   ```
5. **Update documentation** if behaviour changes
6. **Open a PR** with a clear description:
   - What does this PR do?
   - Why is this change needed?
   - How has this been tested?
   - Any related issues?
7. **CI must pass** (lint, typecheck, test, build)
8. **Request review** from a maintainer
9. **Address feedback** — push new commits (don't force-push during review)
10. **Squash merge** into `main`

### PR Checklist

- [ ] Code follows the style guidelines
- [ ] Self-review completed
- [ ] Tests added/updated (unit + integration where applicable)
- [ ] Documentation updated
- [ ] No `console.log` or debug statements left
- [ ] No `TODO`/`FIXME` comments without an associated issue
- [ ] All CI checks pass

## Testing

### Running Tests

```bash
pnpm test              # All tests (via Turborepo)
pnpm test -- --watch   # Watch mode (per-package)
```

### Test Types

| Type | Location | Purpose |
|------|----------|---------|
| **Unit** | `*.spec.ts` alongside source | Isolated logic (scoring, permissions, transitions) |
| **Integration** | `*.spec.ts` with Testcontainers | Database, transactions, constraints |
| **E2E** | `tests/e2e/` | Full browser flows (Playwright) |

### Writing Tests

- Place unit tests next to the file: `challenge.service.ts` → `challenge.service.spec.ts`
- Use `describe` blocks for logical grouping
- Test names should be descriptive: `should reject duplicate scored attempt`
- Mock external dependencies, not internal logic
- Integration tests use real PostgreSQL via Testcontainers

## Architecture Decision Records

Significant technical decisions are documented as ADRs in `docs/adr/`. When making a new architectural decision:

1. Copy the template from an existing ADR
2. Document context, options considered, decision, and consequences
3. Number sequentially (ADR-011, ADR-012, etc.)
4. Reference in your PR description

## Questions?

- Open a [GitHub Discussion](https://github.com/henrylee94/bug-hunt/discussions) for questions
- Open a [GitHub Issue](https://github.com/henrylee94/bug-hunt/issues) for bugs or feature requests
- See `SECURITY.md` for security vulnerability reports

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
