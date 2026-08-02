# Authorisation Model

## Role Hierarchy

```
ADMIN > EDITOR > MEMBER > (unauthenticated)
```

## Roles

| Role | Description | Assignment |
|------|-------------|------------|
| MEMBER | Default role for registered users | Auto-assigned on registration |
| EDITOR | Can create, edit, and submit challenges for review | Manually assigned by ADMIN |
| ADMIN | Full system access | Manually assigned |

## Permission Matrix

| Permission | MEMBER | EDITOR | ADMIN |
|-----------|--------|--------|-------|
| challenge:create | ❌ | ✅ | ✅ |
| challenge:update:own | ❌ | ✅ (own drafts only) | ✅ |
| challenge:update:any | ❌ | ❌ | ✅ |
| challenge:review | ❌ | ❌ | ✅ |
| challenge:publish | ❌ | ❌ | ✅ |
| challenge:archive | ❌ | ❌ | ✅ |
| report:create | ✅ | ✅ | ✅ |
| report:review | ❌ | ❌ | ✅ |
| user:suspend | ❌ | ❌ | ✅ |
| audit:read | ❌ | ❌ | ✅ |
| category:manage | ❌ | ❌ | ✅ |
| tag:manage | ❌ | ❌ | ✅ |

## Guard Stack

```typescript
// Public endpoint (no auth required)
@Public()  // OptionalAuthGuard: attaches user if token present, null otherwise

// Authenticated endpoint
@UseGuards(JwtAuthGuard)  // Requires valid access token

// Role-gated endpoint
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)

// Permission-gated endpoint
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions(Permission.CHALLENGE_CREATE)
```

## Authorization Layers

### Layer 1: Transport (Guards)

Guards run at the HTTP layer before the controller method:
- `JwtAuthGuard`: Validates access token, attaches user to request
- `OptionalAuthGuard`: Attaches user if token present, null otherwise
- `RolesGuard`: Checks user has required role
- `PermissionsGuard`: Checks user has required permission

### Layer 2: Application (Ownership & State)

Application services re-check authorization beyond what guards enforce:
- **Ownership checks**: Editor can only edit own drafts
- **State checks**: Can only transition challenges through valid lifecycle states
- **Business rules**: One scored attempt per user/challenge

### Layer 3: Data (Repository)

Repository queries are scoped to authorized data:
- Published challenges only for public endpoints
- Own data for profile operations
- All data for admin operations

## Ownership Rules

| Resource | Owner | Others |
|----------|-------|--------|
| Challenge (DRAFT) | Created by editor | Invisible to others |
| Challenge (IN_REVIEW) | Created by editor | Visible to ADMIN reviewers |
| Challenge (PUBLISHED) | System-owned | Public read |
| Attempt | User who made it | Leaderboard aggregate only |
| Profile | User who owns it | Public if isPublic=true |
| Session | User who owns it | Invisible to others |
| Report | User who filed it | Visible to ADMIN |

## State-Dependent Permissions

```typescript
// Challenge lifecycle permissions
const CHALLENGE_TRANSITIONS = {
  DRAFT: {
    canEdit: [owner, ADMIN],
    canTransitionTo: ['IN_REVIEW'],
    canTransitionToBy: {
      IN_REVIEW: [owner, ADMIN],  // owner can submit own draft
    },
  },
  IN_REVIEW: {
    canEdit: [ADMIN],
    canTransitionTo: ['APPROVED', 'DRAFT'],  // reject back to draft
    canTransitionToBy: {
      APPROVED: [ADMIN],
      DRAFT: [ADMIN],  // request changes
    },
  },
  APPROVED: {
    canTransitionTo: ['SCHEDULED'],
    canTransitionToBy: {
      SCHEDULED: [ADMIN],
    },
  },
  SCHEDULED: {
    canTransitionTo: ['PUBLISHED', 'APPROVED'],  // unschedule
    canTransitionToBy: {
      PUBLISHED: [system],  // automated at scheduled time
      APPROVED: [ADMIN],    // unschedule
    },
  },
  PUBLISHED: {
    canTransitionTo: ['ARCHIVED'],
    canTransitionToBy: {
      ARCHIVED: [ADMIN],
    },
  },
  ARCHIVED: {
    canTransitionTo: [],  // terminal state
  },
};
```

## Enforcement Checklist

- [ ] Every protected endpoint has `@UseGuards(JwtAuthGuard)`
- [ ] Every admin endpoint has `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(ADMIN)`
- [ ] Application services verify ownership before mutations
- [ ] Application services verify state before transitions
- [ ] Repository queries scope data by authorization
- [ ] Guest endpoints use `@Public()` and handle null user
- [ ] Unauthorized access returns `401` (no token) or `403` (insufficient permissions)
- [ ] No business logic in controllers (only validation + delegation)
