# ADR-010: Observability Baseline

## Status

Accepted

## Context

The application needs basic observability for debugging, monitoring, and operational awareness. We need structured logging, metrics, and health checks without over-engineering for v1.

## Decision

**Structured JSON logging + request correlation + health endpoints + basic Prometheus metrics.**

### Structured Logging

```typescript
// Log format
{
  "level": "info",
  "timestamp": "2026-08-02T03:35:00.000Z",
  "message": "Challenge attempted",
  "context": {
    "requestId": "req_01ABC...",
    "correlationId": "corr_01XYZ...",
    "module": "attempts",
    "operation": "submitAttempt",
    "userId": "usr_01...",
    "challengeId": "ch_01...",
    "outcome": "correct",
    "durationMs": 45
  }
}
```

### Redaction Rules

Never log:
- Passwords (hashed or plaintext)
- Tokens (access, refresh, verification, reset)
- Cookies
- API keys
- PII beyond userId

Use `LogRedactionInterceptor` to scrub sensitive fields.

### Health Endpoints

| Endpoint | Purpose | Returns |
|----------|---------|---------|
| `GET /health` | Liveness | `200 OK` with basic status |
| `GET /health/ready` | Readiness | DB + Redis connectivity check |

### Metrics (Prometheus format)

```
http_requests_total{method, route, status}
http_request_duration_seconds{method, route}
auth_login_failures_total{reason}
challenge_attempts_total{difficulty, outcome}
challenge_correct_total{category}
job_attempts_total{job_type}
job_failures_total{job_type}
scheduled_publication_failures_total
```

### Correlation

- Every request gets a `requestId` (generated at gateway/interceptor)
- Propagated via `X-Request-Id` header
- Worker jobs get `jobId` linked to originating `requestId` where applicable

### What we're NOT doing in v1

- OpenTelemetry tracing (add if latency debugging needed)
- Grafana dashboards (metrics exist, dashboards are screenshots)
- Distributed tracing (single monolith doesn't need it)
- Custom alerting (rely on health endpoint + basic metrics)

## Alternatives

| Option | Pros | Cons |
|--------|------|------|
| **Structured JSON + Prometheus (CHOSEN)** | Simple, effective, widely supported, nestjs-pino integration | Manual metric naming discipline |
| OpenTelemetry full stack | Industry standard tracing | Complex setup, overkill for monolith v1 |
| Winston + ELK | Rich logging ecosystem | Heavy infrastructure (Elasticsearch) |
| Built-in NestJS Logger | Zero dependencies | No structured JSON by default, less performant |

## Consequences

+ Debugging via structured logs is immediate
+ Correlation IDs trace requests across modules
+ Health endpoints enable container orchestration readiness checks
+ Metrics provide basic operational visibility
+ Redaction prevents credential leakage in logs
- Structured logging discipline required (every log must include context)
- Metric cardinality must be controlled (no user IDs in labels)

## Follow-up

- Implement logging module in Phase 1 foundation
- Add health endpoints in Phase 1
- Add metrics in Phase 7 (Engineering Quality)
- Consider OpenTelemetry in future if latency issues arise
