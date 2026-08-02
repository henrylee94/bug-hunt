# Observability

## Logging

### Structured JSON Format

```json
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

### Log Levels

| Level | Usage |
|-------|-------|
| error | Unhandled exceptions, database failures, job failures |
| warn | Rate limit hits, deprecated API usage, retry attempts |
| info | Request completion, job success, state transitions |
| debug | Development diagnostics, query timing (dev only) |

### Redaction Rules

These fields are NEVER logged:

- Passwords (hashed or plaintext)
- Tokens (access, refresh, verification, reset)
- Cookies
- API keys, secrets, environment variables
- PII beyond userId (no email, no IP in production)

Implementation: `LogRedactionInterceptor` scrubs sensitive fields before output.

### Correlation

- Every request gets a `requestId` (UUID, generated at gateway interceptor)
- Propagated via `X-Request-Id` header (response) and `X-Correlation-Id` header (request)
- Worker jobs link to originating `requestId` where applicable
- All log entries within a request share the same `requestId`

## Health Endpoints

### Liveness: `GET /health`

```json
{
  "status": "ok",
  "timestamp": "2026-08-02T03:35:00.000Z",
  "version": "1.0.0"
}
```

Always returns 200 if the process is running.

### Readiness: `GET /health/ready`

```json
{
  "status": "ready",
  "timestamp": "2026-08-02T03:35:00.000Z",
  "checks": {
    "database": { "status": "ok", "latencyMs": 2 },
    "redis": { "status": "ok", "latencyMs": 1 }
  }
}
```

Returns 200 if all checks pass, 503 if any fail.

## Metrics (Prometheus Format)

### HTTP Metrics

```
http_requests_total{method="GET", route="/api/v1/challenges/today", status="200"}
http_request_duration_seconds{method="GET", route="/api/v1/challenges/today", status="200"}
```

### Authentication Metrics

```
auth_login_failures_total{reason="invalid_password"}
auth_login_failures_total{reason="email_not_verified"}
auth_token_refresh_total{outcome="success"}
auth_token_refresh_total{outcome="reuse_detected"}
```

### Game Metrics

```
challenge_attempts_total{difficulty="MEDIUM", outcome="correct"}
challenge_attempts_total{difficulty="MEDIUM", outcome="incorrect"}
challenge_correct_total{category="typescript"}
```

### Job Metrics

```
job_attempts_total{job_type="verification-email", outcome="success"}
job_failures_total{job_type="verification-email", reason="smtp_timeout"}
scheduled_publication_failures_total
```

### Metric Naming Conventions

- Use snake_case
- Use `_total` suffix for counters
- Use `_seconds` suffix for durations
- Use `_bytes` suffix for sizes
- Cardinality: no user IDs, no tokens, no free-text labels

## Graceful Shutdown

```
SIGTERM received
  → Stop accepting new HTTP requests (503 on /health)
  → Drain in-flight requests (max 30s)
  → Worker: drain in-flight jobs (max 30s)
  → Close PostgreSQL connection pool
  → Close Redis connection
  → Flush logs
  → Exit 0
```

## What We're NOT Doing in v1

- OpenTelemetry distributed tracing
- Grafana dashboards
- Custom alerting rules
- Log aggregation infrastructure (ELK, Loki)
- Distributed tracing (single monolith)
- APM tools
