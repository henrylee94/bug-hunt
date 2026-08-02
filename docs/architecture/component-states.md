# Component State Matrix

## Auth State

| Component | State | Values | Source |
|-----------|-------|--------|--------|
| AuthProvider | `user` | `null \| User` | JWT payload |
| AuthProvider | `isAuthenticated` | `boolean` | user !== null |
| AuthProvider | `isLoading` | `boolean` | token refresh in progress |
| AuthProvider | `accessToken` | `string \| null` | JS closure |
| LoginForm | `email` | `string` | input |
| LoginForm | `password` | `string` | input |
| LoginForm | `isSubmitting` | `boolean` | API call in flight |
| LoginForm | `error` | `string \| null` | API error |
| RegisterForm | `step` | `'form' \| 'verify-email' \| 'success'` | flow state |

## Challenge State

| Component | State | Values | Source |
|-----------|-------|--------|--------|
| ChallengePage | `challenge` | `Challenge \| null` | API |
| ChallengePage | `status` | `'loading' \| 'error' \| 'empty' \| 'unpublished' \| 'ready' \| 'completed'` | derived |
| ChallengePage | `selectedOption` | `string \| null` | user selection |
| ChallengePage | `isSubmitting` | `boolean` | API call in flight |
| ChallengePage | `attemptResult` | `AttemptResult \| null` | API response |
| CodePanel | `copied` | `boolean` | clipboard feedback |
| OptionList | `disabled` | `boolean` | after submission or loading |
| ResultOverlay | `visible` | `boolean` | after submission |
| ResultOverlay | `tab` | `'selected' \| 'correct'` | tab switch |

## Leaderboard State

| Component | State | Values | Source |
|-----------|-------|--------|--------|
| LeaderboardPage | `activeTab` | `'daily' \| 'weekly' \| 'all-time' \| 'streak'` | URL param |
| LeaderboardPage | `entries` | `LeaderboardEntry[]` | API |
| LeaderboardPage | `status` | `'loading' \| 'error' \| 'ready'` | derived |

## Profile State

| Component | State | Values | Source |
|-----------|-------|--------|--------|
| ProfilePage | `profile` | `UserProfile \| null` | API |
| ProfilePage | `isOwnProfile` | `boolean` | user.id === profile.userId |
| ProfileEditForm | `displayName` | `string` | input |
| ProfileEditForm | `bio` | `string` | input |
| ProfileEditForm | `isPublic` | `boolean` | toggle |
| ProfileEditForm | `isDirty` | `boolean` | comparison |

## Admin State

| Component | State | Values | Source |
|-----------|-------|--------|--------|
| ChallengeList | `filters` | `{ status, category, difficulty }` | URL params |
| ChallengeList | `challenges` | `Challenge[]` | API |
| ChallengeEditor | `draft` | `ChallengeDraft` | form |
| ChallengeEditor | `preview` | `Challenge \| null` | computed |
| ReviewQueue | `queue` | `Challenge[]` | API |
| ReviewQueue | `action` | `'approve' \| 'reject' \| null` | selected action |

## Session State

| Component | State | Values | Source |
|-----------|-------|--------|--------|
| SessionList | `sessions` | `Session[]` | API |
| SessionList | `currentSessionId` | `string` | JWT session claim |

## Loading/Error/Empty Patterns

Every data-fetching component follows this state machine:

```
IDLE → LOADING → SUCCESS/ERROR/EMPTY

IDLE:     Initial state, no fetch started
LOADING:  API call in flight, show skeleton
SUCCESS:  Data loaded, render content
ERROR:    API failed, show retry button + error message
EMPTY:    Data loaded but empty collection, show empty state
```

### Skeleton Rules

- Skeleton matches final layout shape
- Animation: subtle pulse (or reduced motion: static gray blocks)
- Minimum 3 skeleton items for lists
- Single skeleton card for detail views

### Error State Rules

- Show specific error message (not generic "Something went wrong")
- Provide retry action where applicable
- Log error to console for debugging
- Never show raw error messages to users

### Empty State Rules

- Meaningful illustration or icon
- Clear explanation of why it's empty
- Call-to-action to fix it (if applicable)
- Example: "No challenges attempted yet. Play today's challenge to get started!"
