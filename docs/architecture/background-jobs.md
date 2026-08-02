# Background Jobs

## Job Queue Architecture

```
API Server                          Worker Process
    │                                     │
    │  BullMQ addJob()                    │
    ├─────────────────→ Redis ───────────→├─→ Processor
    │                   (queue)           │   ├─→ verification-email
    │                                     │   ├─→ reset-email
    │                                     │   ├─→ scheduled-publication
    │                                     │   ├─→ badge-award
    │                                     │   └─→ notification
    │                                     │
    │                                     ├─→ Success → remove job
    │                                     └─→ Failure → retry or move to failed
```

## Job Types (v1)

### verification-email

| Property | Value |
|----------|-------|
| Trigger | User registration |
| Queue | email |
| Retry | 3 attempts, exponential backoff (1s, 5s, 25s) |
| Idempotent | Yes (by userId — re-queuing replaces previous) |
| Payload | `{ userId, email, tokenRaw }` |
| Worker action | Send verification email via SMTP/MailHog |

### reset-email

| Property | Value |
|----------|-------|
| Trigger | Forgot password request |
| Queue | email |
| Retry | 3 attempts, exponential backoff |
| Idempotent | Yes (by userId) |
| Payload | `{ userId, email, tokenRaw }` |
| Worker action | Send reset email via SMTP/MailHog |

### scheduled-publication

| Property | Value |
|----------|-------|
| Trigger | Admin schedules a challenge |
| Queue | publishing |
| Retry | 3 attempts, exponential backoff |
| Idempotent | Yes (by challengeId + scheduledDate) |
| Payload | `{ challengeId, scheduledFor }` |
| Delayed | Yes — delayedUntil = scheduledFor timestamp |
| Worker action | Publish challenge, update state, audit log |

### badge-award

| Property | Value |
|----------|-------|
| Trigger | After attempt submission |
| Queue | badges |
| Retry | 2 attempts, exponential backoff |
| Idempotent | Yes (by badgeType + userId — checked before insert) |
| Payload | `{ userId, badgeType, awardedFrom }` |
| Worker action | Award badge if not already earned |

### notification

| Property | Value |
|----------|-------|
| Trigger | Various (badge earned, streak milestone) |
| Queue | notifications |
| Retry | 1 attempt |
| Idempotent | Yes (by notificationId) |
| Payload | `{ userId, type, title, message }` |
| Worker action | Create notification record |

## What Stays Synchronous

These operations MUST complete within the request/response cycle:

- Attempt submission and scoring (transactional)
- Authentication flows (login, register, refresh)
- Challenge CRUD operations
- Leaderboard queries (read-only)
- Profile updates

## Worker Process

### Startup

```typescript
// Worker bootstrap
async function bootstrap() {
  const app = await NestFactory.create(WorkerModule);
  
  // Graceful shutdown
  app.enableShutdownHooks();
  
  // Wait for queue connections
  await app.get<Queue>(BULLMQ_CONNECTION).waitUntilReady();
  
  await app.listen(0); // No HTTP port needed
}
```

### Graceful Shutdown

1. Receive SIGTERM/SIGINT
2. Stop accepting new jobs
3. Wait for in-flight jobs to complete (max 30s)
4. Close Redis connection
5. Close PostgreSQL connection
6. Exit

### Job Monitoring

- Failed jobs visible in BullMQ dashboard (if enabled)
- Structured logs for every job: start, success, failure
- Metrics: `job_attempts_total`, `job_failures_total`

## Duplicate Delivery Handling

BullMQ provides at-least-once delivery. Handlers must be idempotent:

```typescript
async function handleVerificationEmail(job: Job) {
  const { userId, tokenRaw } = job.data;
  
  // Idempotency check: skip if already verified
  const user = await userRepo.findOne({ where: { id: userId } });
  if (!user || user.emailVerified) {
    return { skipped: true, reason: 'already_verified' };
  }
  
  // Send email
  await emailService.sendVerification(user.email, tokenRaw);
  
  return { sent: true };
}
```

## Error Handling

| Scenario | Action |
|----------|--------|
| Job fails (retryable) | BullMQ retries with exponential backoff |
| Job fails (permanent) | Move to failed jobs, log error, alert |
| Worker crashes | In-flight jobs return to queue (BullMQ visibility timeout) |
| Redis connection lost | BullMQ reconnects automatically, jobs queued in memory |
| Graceful shutdown timeout | Force kill remaining jobs, log warning |
