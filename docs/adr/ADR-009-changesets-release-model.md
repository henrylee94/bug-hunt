# ADR-009: Changesets & Release Model

## Status

Accepted

## Context

The monorepo contains publishable packages (`@bug-hunt/api-client`, `@bug-hunt/contracts`, `@bug-hunt/ui`, `@bug-hunt/eslint-config`, `@bug-hunt/typescript-config`). We need automated versioning, changelog generation, and release coordination.

## Decision

**Changesets** for package version management. Manual approval for publish and deploy.

### Flow

```
Feature branch → changeset added → PR merged to main
  → Changesets bot creates "Version Packages" PR
  → Human reviews and merges version PR
  → Changelog updated, packages versioned
  → Tag created → CI publishes (after approval)
  → Deployment triggered (after approval)
```

### When Changeset is Needed

| Change | Changeset? |
|--------|-----------|
| Package API change (breaking/feature/fix) | Yes |
| Internal test change | No |
| Typo-only docs | No |
| CI-only change | No |
| Private refactor (no package output change) | No |

### Packages Under Changesets

```yaml
packages:
  - '@bug-hunt/api-client'
  - '@bug-hunt/contracts'
  - '@bug-hunt/ui'
  - '@bug-hunt/eslint-config'
  - '@bug-hunt/typescript-config'
```

Apps (`web`, `api`, `worker`) are not published to npm — they deploy as containers.

### Semantic Versioning

- **Major**: Breaking API contract change
- **Minor**: New feature, backward-compatible
- **Patch**: Bug fix, documentation, internal improvement

### Release Tag Format

```
@bug-hunt/api-client@1.2.3
@bug-hunt/contracts@1.2.3
```

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| Changesets | Industry standard for monorepos, good GitHub integration, changelog generation | Requires PR workflow |
| Semantic Release | Fully automated | Less control, harder with monorepo |
| Manual versioning | Full control | Error-prone, tedious, no changelog |
| Lerna | Monorepo publishing | Primarily for publishing, less changelog focus |

## Consequences

+ Automated version management
+ Generated changelogs
+ Clear release history via git tags
+ Breaking changes require major version bump
+ Manual approval gate for publish prevents accidental releases
- Changeset discipline required (developers must add changesets)
- Version PRs create noise in git history (acceptable trade-off)

## Follow-up

- Initialize Changesets in Phase 7 (Engineering Quality)
- Configure GitHub Actions for version PR automation
- Document release process in `docs/engineering-standards/commits-and-releases.md`
