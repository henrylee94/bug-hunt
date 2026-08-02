# ADR-004: OpenAPI Generated Client

## Status

Accepted

## Context

The frontend needs a typed API client that stays in sync with the backend. Manual duplication is error-prone. We need CI-enforced contract freshness.

## Decision

**Backend generates OpenAPI spec → Frontend generates TypeScript client from spec → CI checks drift.**

### Stack

| Component | Tool | Purpose |
|-----------|------|---------|
| OpenAPI generation | `@nestjs/swagger` (decorators) | Auto-generate spec from NestJS controllers |
| Spec output | `packages/contracts/openapi.json` | Version-controlled spec |
| Client generation | `openapi-typescript-codegen` or `openapi-typescript` | Generate typed client or types |
| CI check | Script comparing generated output | Fail CI on drift |

### Flow

1. NestJS controllers use `@ApiProperty()`, `@ApiOperation()`, `@ApiResponse()` decorators
2. `pnpm build:openapi` generates `packages/contracts/openapi.json`
3. `pnpm generate:client` creates `packages/api-client/src/` from spec
4. Frontend imports from `@bug-hunt/api-client`
5. CI runs both generation steps and checks for uncommitted changes

### Why not tRPC

- tRPC is excellent for TypeScript-to-TypeScript but creates tight coupling
- OpenAPI is language-agnostic (future mobile clients, third-party integrations)
- Portfolio demonstrates industry-standard API contract management
- Spec serves as documentation artifact

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| OpenAPI + codegen | Industry standard, language-agnostic, documentable | Decorator verbosity, generation step in build |
| tRPC | Zero-overhead typing, no codegen | Tight coupling, no standalone spec, less portfolio value |
| Manual types | Full control | Drift guaranteed, maintenance burden |
| GraphQL | Flexible querying | Different paradigm, overkill for v1 |

## Consequences

+ Single source of truth for API contract
+ CI catches breaking changes
+ Generated client eliminates manual fetch code
+ OpenAPI spec enables Swagger UI, Postman import, future integrations
+ Strong portfolio signal (real API governance)
- Decorator overhead on controllers (acceptable, becomes habit)
- Codegen step must be in dev workflow and CI
- Must handle discriminated unions and error envelopes in codegen

## Follow-up

- Set up `@nestjs/swagger` in Phase 1 foundation
- Create codegen pipeline in Phase 7 (Engineering Quality)
- Add Swagger UI endpoint at `/api/docs` for development
