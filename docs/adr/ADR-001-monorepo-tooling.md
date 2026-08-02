# ADR-001: Monorepo Tooling

## Status

Accepted

## Context

Bug Hunt is a TypeScript monorepo with three apps (web, api, worker) and seven shared packages. We need a build orchestrator that supports pnpm workspaces, caching, and incremental builds without heavy framework lock-in.

## Decision

**Turborepo** as the monorepo build orchestrator, paired with **pnpm workspaces** for package management.

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| Turborepo | Simple config, fast caching, native pnpm support, minimal learning curve | Fewer built-in generators/plugins than Nx |
| Nx | Rich plugin ecosystem, affected commands, generators, graph visualization | Heavier config surface, opinionated project structure, more complex for small projects |
| Lerna (modern) | Familiar to many, pnpm support | Primarily versioning/publishing, not a build orchestrator |
| Rush | Microsoft-backed, strict installs | Complex setup, smaller community |

## Consequences

+ Simple `turbo.json` pipeline configuration
+ Excellent build caching (local and remote-ready)
+ Native pnpm workspace protocol support
+ Low configuration overhead aligns with "simple product, serious engineering"
+ Can add Nx-style affected later if needed via `turbo run --filter=...[origin/main]`
- No built-in code generators (acceptable — we create our own templates)
- No dependency graph visualization UI (acceptable — `turbo graph` CLI suffices)

## Follow-up

- Configure pipeline: build → typecheck → lint → test → test:integration → test:e2e
- Add `turbo run build --watch` for development
- Consider Turborepo remote caching for CI later
