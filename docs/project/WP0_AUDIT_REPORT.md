# WP0 — Audit and Reconciliation Report

**Date:** 2026-08-03  
**Status:** ✅ COMPLETE

---

## 1. Backend Endpoint Inventory

### Auth Module (`/api/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | No | Create account |
| POST | `/login` | No | Get access + refresh tokens |
| POST | `/refresh` | Cookie | Rotate refresh token |
| POST | `/logout` | Yes | Revoke session |

### Challenges Module (`/api/challenges`)
| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/` | No | — | List published challenges |
| GET | `/:id` | No | — | Get challenge by ID |
| POST | `/` | Yes | Editor/Admin | Create challenge |
| PUT | `/:id` | Yes | Owner/Admin | Update challenge |
| DELETE | `/:id` | Yes | Owner/Admin | Delete challenge |
| POST | `/:id/submit` | Yes | Member+ | Submit attempt |
| POST | `/:id/review` | Yes | Admin | Review challenge |
| POST | `/:id/schedule` | Yes | Admin | Schedule publication |
| POST | `/:id/publish` | Yes | Admin | Force publish |
| POST | `/:id/archive` | Yes | Admin | Archive challenge |

### Attempts Module (`/api/attempts`)
| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| POST | `/` | Yes | Member+ | Start attempt |
| POST | `/:attemptId/submit` | Yes | Member+ | Submit answer |
| GET | `/:attemptId/result` | Yes | Member+ | Get attempt result |
| GET | `/history` | Yes | Member+ | User's attempt history |

### Leaderboard Module (`/api/leaderboard`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/weekly` | No | Weekly rankings |
| GET | `/all-time` | No | All-time rankings |
| GET | `/rank` | Yes | Current user's rank |

### Profile Module (`/api/profile`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/me` | Yes | Current user's profile |
| PATCH | `/me` | Yes | Update profile |
| GET | `/:userId/public` | No | Public profile |

### Badges Module (`/api/badges`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | Yes | Current user's badges |
| GET | `/:userId` | No | User's badges |

### Reports Module (`/api/reports`)
| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/overview` | Yes | Admin | Report statistics |
| GET | `/user/:id` | Yes | Admin | Reports by user |
| GET | `/challenge/:id` | Yes | Admin | Reports by challenge |

### Audit Module (`/api/audit`)
| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/` | Yes | Admin | Audit log entries |

### Notifications Module (`/api/notifications`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | Yes | User's notifications |
| PATCH | `/:id/read` | Yes | Mark as read |
| PATCH | `/read-all` | Yes | Mark all as read |

### Admin Module (`/api/admin`)
| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/stats` | Yes | Admin | Dashboard statistics |
| GET | `/users` | Yes | Admin | List all users |
| PATCH | `/users/:id/role` | Yes | Admin | Change user role |
| POST | `/challenges/:id/force-publish` | Yes | Admin | Force publish |

### Health Module (`/api/health`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | No | Liveness check |
| GET | `/ready` | No | Readiness check |

---

## 2. Generated API Client Assessment

**Current State:** Minimal — only base `ApiClient` class with HTTP methods.

**Missing:**
- Type-safe method for each endpoint
- Request/response types per endpoint
- Query parameter types
- Path parameter types

**Decision:** Build typed API layer in `lib/api/` rather than fix code generation. More reliable for portfolio.

---

## 3. Existing Frontend Assessment

**Current State:** Single placeholder page.

**Files:**
- `apps/web/src/app/layout.tsx` — Root layout
- `apps/web/src/app/page.tsx` — "CAN YOU SPOT THE BUG?" placeholder
- `apps/web/src/app/page.spec.tsx` — Basic test

**Missing:** Everything — no design system, no components, no pages, no API integration.

---

## 4. API-to-Page Coverage Matrix

| Backend Capability | Required Page | Priority | Status |
|-------------------|---------------|----------|--------|
| Auth: Register | `/register` | P0 | ❌ Missing |
| Auth: Login | `/login` | P0 | ❌ Missing |
| Auth: Refresh | (automatic) | P0 | ❌ Missing |
| Auth: Logout | (navigation) | P0 | ❌ Missing |
| Challenges: List | `/challenges` | P1 | ❌ Missing |
| Challenges: Detail | `/challenge/[id]` | P0 | ❌ Missing |
| Challenges: Create | `/editor/challenges/new` | P2 | ❌ Missing |
| Challenges: Edit | `/editor/challenges/[id]` | P2 | ❌ Missing |
| Attempts: Submit | (challenge page) | P0 | ❌ Missing |
| Attempts: Result | (challenge page) | P0 | ❌ Missing |
| Attempts: History | `/history` | P1 | ❌ Missing |
| Leaderboard: Weekly | `/leaderboard` | P1 | ❌ Missing |
| Leaderboard: All-time | `/leaderboard` | P1 | ❌ Missing |
| Profile: Me | `/settings/profile` | P1 | ❌ Missing |
| Profile: Public | `/profile/[id]` | P1 | ❌ Missing |
| Badges: List | `/badges` | P1 | ❌ Missing |
| Reports: Overview | `/admin/reports` | P2 | ❌ Missing |
| Audit: Log | `/admin/audit` | P2 | ❌ Missing |
| Admin: Stats | `/admin` | P2 | ❌ Missing |
| Admin: Users | `/admin/users` | P2 | ❌ Missing |
| Notifications | (header dropdown) | P1 | ❌ Missing |
| Health: Ready | (deployment) | P0 | N/A |

---

## 5. Backend Blockers

| Issue | Impact | Resolution |
|-------|--------|------------|
| No email verification endpoint | Auth flow incomplete | Add `POST /auth/verify-email` |
| No password reset endpoint | Auth flow incomplete | Add `POST /auth/forgot-password`, `POST /auth/reset-password` |
| No session list endpoint | Session management impossible | Add `GET /sessions`, `DELETE /sessions/:id`, `DELETE /sessions` |
| No "today's challenge" endpoint | Core feature missing | Add `GET /challenges/today` |
| No daily leaderboard | Feature gap | Add `GET /leaderboard/daily` |
| No streak endpoint | Feature gap | Add `GET /leaderboard/streaks` or include in profile |
| No category list endpoint | Navigation missing | Add `GET /categories` |
| No tag list endpoint | Filtering missing | Add `GET /tags` |

---

## 6. Page Inventory (Required)

### Public Routes
| Route | Page | Priority |
|-------|------|----------|
| `/` | Landing page | P0 |
| `/challenge/today` | Today's challenge | P0 |
| `/challenge/[id]` | Challenge detail | P0 |
| `/leaderboard` | Leaderboards | P1 |
| `/categories` | Categories | P1 |
| `/login` | Login | P0 |
| `/register` | Register | P0 |
| `/verify-email` | Email verification | P0 |
| `/forgot-password` | Forgot password | P0 |
| `/reset-password` | Reset password | P0 |

### Member Routes
| Route | Page | Priority |
|-------|------|----------|
| `/dashboard` | Dashboard | P1 |
| `/history` | Attempt history | P1 |
| `/badges` | Badges | P1 |
| `/profile/[id]` | Public profile | P1 |
| `/settings/profile` | Profile settings | P1 |
| `/settings/sessions` | Session management | P1 |
| `/settings/privacy` | Privacy settings | P2 |

### Editor Routes
| Route | Page | Priority |
|-------|------|----------|
| `/editor` | Editor dashboard | P2 |
| `/editor/challenges` | My challenges | P2 |
| `/editor/challenges/new` | Create challenge | P2 |
| `/editor/challenges/[id]/edit` | Edit challenge | P2 |
| `/editor/challenges/[id]/preview` | Preview challenge | P2 |
| `/editor/review` | Review queue | P2 |

### Admin Routes
| Route | Page | Priority |
|-------|------|----------|
| `/admin` | Admin dashboard | P2 |
| `/admin/challenges` | Challenge management | P2 |
| `/admin/challenges/[id]` | Challenge detail | P2 |
| `/admin/reports` | Reports | P2 |
| `/admin/reports/[id]` | Report detail | P2 |
| `/admin/users` | User management | P2 |
| `/admin/audit` | Audit log | P2 |
| `/admin/categories` | Category management | P2 |
| `/admin/tags` | Tag management | P2 |

---

## 7. Implementation Backlog

### WP1 — Foundation (Est: 2-3 hours)
- Install dependencies (Tailwind, shadcn/ui, React Query, Zustand)
- Create design tokens and themes
- Build shared components (Button, Input, Card, etc.)
- Create app shell with navigation
- Set up API client layer
- Create auth context/provider

### WP2 — Public Experience (Est: 3-4 hours)
- Landing page with hero, features, CTA
- Public challenge page (read-only)
- Public leaderboard preview
- Categories page
- Responsive navigation

### WP3 — Authentication (Est: 2-3 hours)
- Login page
- Register page
- Email verification flow
- Forgot/reset password
- Token refresh handling
- Protected route wrapper

### WP4 — Core Game (Est: 3-4 hours)
- Challenge detail with code display
- Answer selection and submission
- Result panel with explanation
- Score/streak display
- History page

### WP5 — Member Experience (Est: 2-3 hours)
- Dashboard with stats
- Profile page
- Profile settings
- Privacy settings
- Session management
- Badges page

### WP6 — Editor & Admin (Est: 4-5 hours)
- Editor challenge CRUD
- Challenge preview
- Admin dashboard
- Challenge management
- Report management
- User management
- Audit log

### WP7 — Quality (Est: 3-4 hours)
- Component tests
- E2E tests (Playwright)
- Accessibility audit
- Performance optimization
- Documentation
- Screenshots/GIF

### WP8 — Deployment (Est: 2-3 hours)
- Production configuration
- Vercel deployment
- Environment variables
- Smoke tests
- README update

---

## 8. Decisions

1. **API Client:** Build typed wrapper manually (not code-gen) — more reliable
2. **Styling:** Tailwind CSS + shadcn/ui — industry standard, portfolio-friendly
3. **State:** React Query for server state, Zustand for client state if needed
4. **Testing:** Vitest for unit, Playwright for E2E
5. **Deployment:** Vercel (frontend) + Railway/Render (backend) — free tier

---

## 9. Gate Status

| Gate | Status |
|------|--------|
| Every backend capability classified | ✅ |
| No unsupported frontend feature assumed | ✅ |
| Backend blockers identified | ✅ |
| Page inventory complete | ✅ |
| Implementation backlog created | ✅ |

**WP0 GATE: ✅ PASS — Ready to proceed to WP1**
