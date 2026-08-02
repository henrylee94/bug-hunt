# System Context

## Overview

Bug Hunt sits at the intersection of a public-facing game and a content management system. The system context defines the boundaries and external interactions.

## Actors

| Actor | Description | Auth Level |
|-------|-------------|------------|
| Guest Visitor | Anonymous browser user, plays challenges without account | None |
| Registered Member | Authenticated user with profile, streak, leaderboard standing | JWT |
| Editor | Content creator who drafts and submits challenges | JWT + EDITOR role |
| Administrator | Full system operator who reviews, publishes, moderates | JWT + ADMIN role |
| Background Worker | Internal process handling async jobs | Internal |

## External Systems

| System | Direction | Purpose | v1 Status |
|--------|-----------|---------|-----------|
| PostgreSQL | Outbound | Primary data store | Required |
| Redis | Outbound | BullMQ job queue backend | Required |
| MailHog | Outbound | Local email capture (dev only) | Dev only |
| SMTP Server | Outbound | Email delivery (production) | Future |

## System Boundary

```
┌─────────────────────────────────────────────────────────┐
│                    BOUNDARY: Bug Hunt                     │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │   Web    │  │   API    │  │  Worker  │              │
│  │ (Next.js)│  │ (NestJS) │  │ (BullMQ) │              │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘              │
│       │              │              │                    │
│       └──────────────┼──────────────┘                    │
│                      │                                   │
└──────────────────────┼───────────────────────────────────┘
                       │
            ┌──────────┼──────────┐
            ▼          ▼          ▼
      ┌──────────┐ ┌──────┐ ┌─────────┐
      │PostgreSQL│ │Redis │ │ MailHog │
      └──────────┘ └──────┘ └─────────┘
```

## Data Ownership

- **User data**: Owned by Bug Hunt. Never shared with external systems.
- **Challenge content**: Created within Bug Hunt. No external content sources.
- **Email addresses**: Used for authentication and verification only. Not shared.
- **Scores/leaderboards**: Derived from internal attempts. Not externally sourced.

## Trust Boundaries

1. **Browser → API**: Untrusted input. Validated at transport (DTO) and application layers.
2. **API → Database**: Trusted internal network. Parameterized queries only.
3. **API → Redis**: Trusted internal network. BullMQ protocol.
4. **Worker → Database**: Same trust level as API. Shares data access.
5. **Email → User**: External delivery. Contains verification/reset links with single-use tokens.
