# Frontend Review

## Score: 1/10

Reviewed: `apps/web/src/` (all files), `packages/ui/src/`, `package.json`, `next.config.ts`, `tsconfig.json`

---

## Findings

### Finding 1: Near-Empty Application — Only 3 Source Files

- **Severity:** Critical
- **Evidence:** `apps/web/src/` contains exactly 3 files: `app/layout.tsx`, `app/page.tsx`, `app/page.spec.tsx`
- **Reason:** The frontend is a skeleton. No routes, no components, no hooks, no API integration. The entire web app is a 9-line landing page with a heading, paragraph, and link. There is no actual application to review.
- **Recommendation:** Build the entire frontend. At minimum: challenge page, auth pages (login/register), leaderboard, profile, admin panel — all specified in the project spec.

### Finding 2: No Global Styles, No CSS Files, No Design System

- **Severity:** Critical
- **Evidence:** Zero `.css` or `.scss` files found in `apps/web/src/`. No `global.css`. No `tailwind.config.ts`. No styled-components or CSS-in-JS. `page.tsx` uses bare `<main>`, `<h1>`, `<p>`, `<a>` with zero styling.
- **Reason:** The app renders with browser defaults. No visual design exists. The `@bug-hunt/ui` package is a dependency but contains only utility functions (`cn`, `formatDate`, `formatRelativeTime`) — zero React components.
- **Recommendation:** Install and configure Tailwind CSS (or chosen CSS framework). Build a design system in `@bug-hunt/ui` with Button, Card, Input, Modal, CodeBlock, Timer, and layout components. Add `globals.css` with base resets and theme variables.

### Finding 3: No State Management or Data Fetching

- **Severity:** Critical
- **Evidence:** No hooks (`useEffect`, `useState`, custom hooks) anywhere in `apps/web/src/`. No data fetching library (no `@tanstack/react-query`, no SWR, no fetch wrappers). `@bug-hunt/api-client` is listed as a dependency but never imported or used.
- **Reason:** The frontend cannot communicate with the API. There's no way to load challenges, submit attempts, manage auth state, or display dynamic data.
- **Recommendation:** Add React Query or SWR for server state. Create auth context/provider. Build hooks: `useChallenge()`, `useAttempt()`, `useLeaderboard()`, `useAuth()`. Wire `@bug-hunt/api-client` into these hooks.

### Finding 4: No Routing — Single Page Only

- **Severity:** Critical
- **Evidence:** Only `app/page.tsx` exists under `apps/web/src/app/`. No `challenge/`, `auth/`, `leaderboard/`, `profile/`, `admin/` route directories.
- **Reason:** The app has one page. No navigation. The link `<a href="/challenge/today">` points to a non-existent route.
- **Recommendation:** Create App Router pages per spec: `/challenge/[slug]`, `/auth/login`, `/auth/register`, `/leaderboard`, `/profile/[username]`, `/admin/*`. Add a shared layout with navigation.

### Finding 5: No Accessibility Features

- **Severity:** High
- **Evidence:** `page.tsx` line 4: `<h1>CAN YOU SPOT THE BUG?</h1>` — no semantic landmarks beyond `<main>`. No ARIA attributes. No skip-nav. No focus management. No keyboard navigation. `<a>` tag used without proper semantics for client-side navigation.
- **Reason:** The app is completely inaccessible. Screen readers get a heading and a link. No form labels, no live regions, no color contrast considerations.
- **Recommendation:** Add `<nav>` landmark, skip-to-content link, proper heading hierarchy. All interactive elements need focus indicators. Use `aria-live` regions for score updates and timer. Ensure 4.5:1 contrast ratios.

### Finding 6: No Responsive Layout

- **Severity:** High
- **Evidence:** No media queries, no responsive utilities, no viewport meta tag configuration. No CSS at all.
- **Reason:** The app has no responsive behavior. The spec targets desktop and mobile users for a daily game — mobile experience is critical.
- **Recommendation:** Design mobile-first. Use responsive grid for challenge layout. Ensure code snippets are scrollable on small screens. Test at 320px, 768px, 1024px, 1440px breakpoints.

### Finding 7: No Loading States or Error Boundaries

- **Severity:** High
- **Evidence:** No `loading.tsx`, `error.tsx`, or `not-found.tsx` files in the App Router. No Suspense boundaries. No error boundaries.
- **Reason:** Any data fetching failure or slow load will show a blank page or unhandled error. Next.js App Router supports `loading.tsx` and `error.tsx` natively — neither exists.
- **Recommendation:** Add `loading.tsx` with skeleton screens for each route. Add `error.tsx` with retry buttons. Add `not-found.tsx` for 404s. Wrap dynamic content in `<Suspense>`.

### Finding 8: No Form Validation

- **Severity:** High
- **Evidence:** No forms exist. No validation library (no `zod`, `react-hook-form`, `formik`). No auth forms, no report forms, no admin forms.
- **Reason:** Forms are core to the app (login, register, submit attempt, create challenge, report). Without forms, there is no user interaction.
- **Recommendation:** Install `react-hook-form` + `zod`. Create validated forms for auth, challenge attempts, and admin operations. Show inline errors. Disable submit during loading.

### Finding 9: No Authentication UI

- **Severity:** Critical
- **Evidence:** No auth pages, no auth context, no protected routes, no JWT storage logic, no refresh token handling in the client.
- **Reason:** The API has full auth (register, login, refresh, logout) but the frontend has zero auth integration. Users cannot sign up or log in.
- **Recommendation:** Build auth flow: login page, register page, email verification prompt, forgot password. Create `AuthProvider` context. Store access token in memory, refresh token in HttpOnly cookie. Add route guards.

### Finding 10: No Theme or Dark Mode Support

- **Severity:** Medium
- **Evidence:** No CSS variables, no theme provider, no dark mode toggle. The `@bug-hunt/ui` package's `cn()` utility (line 1-3 of `packages/ui/src/index.ts`) suggests Tailwind was planned but never installed.
- **Reason:** A code-focused game should have a dark theme by default (developers expect it). No theming infrastructure exists.
- **Recommendation:** Add CSS custom properties for colors. Implement light/dark theme toggle. Default to dark theme. Use `next-themes` or similar.

### Finding 11: No Animations or Micro-interactions

- **Severity:** Medium
- **Evidence:** No animation library, no CSS transitions, no Framer Motion. The scoring, streak, and timer — core game mechanics — have no visual feedback.
- **Reason:** A game needs satisfying feedback: score popups, streak counters, timer urgency, correct/incorrect animations. Without these, the experience is flat.
- **Recommendation:** Add Framer Motion for page transitions and score animations. CSS transitions for hover/focus states. Animate the timer with color changes as time runs low.

### Finding 12: `next.config.ts` Missing Critical Settings

- **Severity:** Medium
- **Evidence:** `apps/web/next.config.ts` lines 3-6:
  ```ts
  const nextConfig: NextConfig = {
    reactStrictMode: true,
    transpilePackages: ['@bug-hunt/ui', '@bug-hunt/api-client', '@bug-hunt/contracts'],
  };
  ```
- **Reason:** Missing `output: 'standalone'` (needed for Docker — the Dockerfile copies `.next/standalone` but the config doesn't generate it). Missing `images` config for remote images. Missing `headers` for security (CSP, etc.).
- **Recommendation:** Add `output: 'standalone'`. Configure image domains. Add security headers. Configure `rewrites` for API proxy in development.

### Finding 13: @bug-hunt/ui Package Has No Components

- **Severity:** High
- **Evidence:** `packages/ui/src/index.ts` contains only 3 utility functions: `cn()`, `formatDate()`, `formatRelativeTime()` (26 lines total). Zero React components exported.
- **Reason:** The design system package is empty. It should contain all shared UI components (Button, Card, Input, CodeBlock, Timer, Badge, Avatar, etc.).
- **Recommendation:** Build component library: Button, Card, Input, Select, Modal, CodeBlock (syntax highlighted), Timer, ScoreDisplay, StreakBadge, DifficultyBadge, LeaderboardTable, Navbar, Footer. Use Radix UI primitives for accessibility.

### Finding 14: No Meta Tags or SEO Beyond Basic Title

- **Severity:** Low
- **Evidence:** `layout.tsx` lines 3-6:
  ```ts
  export const metadata: Metadata = {
    title: 'Bug Hunt — Can you spot the bug?',
    description: 'A daily code-debugging game for backend and software engineers.',
  };
  ```
- **Reason:** Only title and description. No Open Graph tags, no favicon, no canonical URLs, no structured data. Social sharing will show generic previews.
- **Recommendation:** Add OG image, favicon, Twitter card metadata. Add per-page metadata for challenge pages. Consider structured data (JSON-LD) for the game.

---

## Summary

The frontend is essentially non-existent. There are 3 files totaling ~24 lines of meaningful code. No styling, no routing beyond the home page, no state management, no API integration, no forms, no auth UI, no design system. The `@bug-hunt/ui` package has utility functions but zero components. The Next.js config is incomplete (missing `output: 'standalone'` needed by the Dockerfile). This is a Phase 0 skeleton at best — the entire frontend needs to be built from scratch.

## Recommendations (prioritized)

1. **Install Tailwind CSS** and create `globals.css` + theme tokens
2. **Build `@bug-hunt/ui` component library** — at minimum: Button, Card, Input, CodeBlock, Timer, Navbar
3. **Create App Router pages** — `/challenge/[slug]`, `/auth/login`, `/auth/register`, `/leaderboard`, `/profile`, `/admin`
4. **Add `output: 'standalone'` to next.config.ts** (fixes Docker build)
5. **Implement auth flow** — AuthProvider context, login/register forms, JWT handling, route guards
6. **Wire API client** — React Query + `@bug-hunt/api-client` hooks
7. **Add loading/error states** — `loading.tsx`, `error.tsx`, skeleton screens
8. **Add form validation** — react-hook-form + zod schemas
9. **Add accessibility** — ARIA attributes, keyboard nav, focus management, skip-nav
10. **Add responsive design** — mobile-first layout, code snippet scrolling
11. **Add animations** — Framer Motion for score/streak/timer feedback
12. **Add dark theme** — CSS variables, next-themes, dark default
