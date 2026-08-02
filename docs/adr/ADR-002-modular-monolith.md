# ADR-002: Modular Monolith

## Status

Accepted

## Context

The spec requires a single deployable unit with clear module boundaries. The backend serves web, API, and background worker concerns. We need an architecture that prevents the codebase from becoming a big ball of mud while avoiding premature microservice distribution.

## Decision

**NestJS modular monolith** — each domain is a NestJS module with explicit public API surface. A single API server handles HTTP. A separate worker process handles BullMQ jobs, sharing domain modules and persistence.

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| NestJS modular monolith | Battle-tested DI, module system, guards, interceptors, pipes; huge ecosystem | NestJS boilerplate; module boundary enforcement is convention-based |
| Express + manual DI | Minimal overhead, full control | No module system, must build scaffolding from scratch |
| Microservices | Independent deploy, language freedom | Operational complexity overkill for v1; contradicts spec |
| Fastify + custom DI | Faster raw throughput | Less ecosystem, more custom code |

## Consequences

+ Single deployment unit simplifies operations
+ NestJS module system provides logical separation
+ Shared TypeORM entities and domain logic between API and Worker
+ OpenAPI generation via `@nestjs/swagger` is mature
+ Guards, interceptors, pipes provide consistent cross-cutting concerns
- Module boundaries are convention-enforced (code review + eslint rules needed)
- Worker shares domain code but runs as separate process (must avoid import cycles)
- NestJS learning curve for decorators and module patterns

## Follow-up

- Create eslint rule or architectural test for module boundary enforcement
- Document public API surface per module in each `<module>.module.ts`
- Worker imports only from `application/` and `domain/` layers, never from `presentation/`
