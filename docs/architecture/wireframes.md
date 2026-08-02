# Wireframes

## Homepage (Mobile)

```
┌──────────────────────────┐
│ ☰  Bug Hunt              │
│──────────────────────────│
│                          │
│  CAN YOU SPOT THE BUG?   │
│                          │
│  One production-style    │
│  coding problem every    │
│  day.                    │
│                          │
│  ┌────────────────────┐  │
│  │ Play today's       │  │
│  │ challenge →        │  │
│  └────────────────────┘  │
│                          │
│  12,847 bugs found       │
│  1,203 streaks alive     │
│                          │
│──────────────────────────│
│ TODAY'S CHALLENGE        │
│                          │
│ ┌──────────────────────┐ │
│ │ 🔴 MEDIUM            │ │
│ │ TypeScript            │ │
│ │                      │ │
│ │ Missing Await in     │ │
│ │ Async Handler        │ │
│ │                      │ │
│ │ A Node.js Express    │ │
│ │ handler fails to     │ │
│ │ await...             │ │
│ │                      │ │
│ │ [Play →]             │ │
│ └──────────────────────┘ │
│                          │
│──────────────────────────│
│ CATEGORIES               │
│                          │
│ ┌────────┐ ┌────────┐   │
│ │TypeScri│ │Node.js │   │
│ │pt 234  │ │189     │   │
│ └────────┘ └────────┘   │
│ ┌────────┐ ┌────────┐   │
│ │NestJS  │ │SQL     │   │
│ │156     │ │142     │   │
│ └────────┘ └────────┘   │
│                          │
│──────────────────────────│
│ HOW IT WORKS             │
│                          │
│ 1️⃣ Read the code        │
│ 2️⃣ Find the bug         │
│ 3️⃣ Choose your fix      │
│ 4️⃣ Build your streak    │
│                          │
│──────────────────────────│
│ LEADERBOARD              │
│                          │
│ #1 🥇 code_ninja   1240 │
│ #2 🥈 bug_slayer   1180 │
│ #3 🥉 refact_hero  1120 │
│ #4    debug_master 1050  │
│ #5    async_pro    980   │
│                          │
│ [See full leaderboard →] │
│                          │
│──────────────────────────│
│ Footer: GitHub | Arch |  │
│ Standards | License      │
└──────────────────────────┘
```

## Challenge Page (Mobile)

```
┌──────────────────────────┐
│ ← Back    Bug Hunt       │
│──────────────────────────│
│                          │
│ MEDIUM · TypeScript      │
│                          │
│ Missing Await in         │
│ Async Handler            │
│                          │
│ ─── Code ────────────── │
│                          │
│  1 │ app.post('/api',    │
│  2 │   async (req, res) │
│  3 │   => {             │
│  4 │     const data =   │
│  5 │       fetchData(); │  ← scrollable
│  6 │     res.json(data) │
│  7 │   }                │
│  8 │ )                  │
│                          │
│ ─── Problem ─────────── │
│                          │
│ This handler has a bug.  │
│ What's wrong with it?    │
│                          │
│ ─── Answer ──────────── │
│                          │
│ ┌──────────────────────┐ │
│ │ A. Missing return    │ │
│ └──────────────────────┘ │
│ ┌──────────────────────┐ │
│ │ B. Missing await     │ │
│ └──────────────────────┘ │
│ ┌──────────────────────┐ │
│ │ C. Wrong HTTP method │ │
│ └──────────────────────┘ │
│ ┌──────────────────────┐ │
│ │ D. Missing error     │ │
│ │    handling          │ │
│ └──────────────────────┘ │
│                          │
│ ┌──────────────────────┐ │
│ │    Submit Answer     │ │ ← sticky bottom
│ └──────────────────────┘ │
└──────────────────────────┘
```

## Challenge Page — After Submission (Mobile)

```
┌──────────────────────────┐
│ ← Back    Bug Hunt       │
│──────────────────────────│
│                          │
│ ✅ Correct! +100 pts     │
│ 🔥 5-day streak          │
│                          │
│ ─── Your Answer ─────── │
│                          │
│ B. Missing await     ✅  │
│                          │
│ ─── Explanation ─────── │
│                          │
│ The async handler doesn't│
│ await fetchData(), so    │
│ res.json() receives a    │
│ Promise, not the data.   │
│                          │
│ ─── Corrected Code ──── │
│                          │
│  1 │ app.post('/api',    │
│  2 │   async (req, res) │
│  3 │   => {             │
│  4 │     const data =   │
│  5 │       await fetch  │  ← await added
│  6 │     res.json(data) │
│  7 │   }                │
│  8 │ )                  │
│                          │
│ ─── Key Takeaway ────── │
│                          │
│ Always await async calls│
│ in async handlers.       │
│                          │
│ ┌──────────────────────┐ │
│ │    Share Result 📋   │ │
│ └──────────────────────┘ │
│ ┌──────────────────────┐ │
│ │ Play another →       │ │
│ └──────────────────────┘ │
└──────────────────────────┘
```

## Profile Page (Mobile)

```
┌──────────────────────────┐
│ ← Back    My Profile     │
│──────────────────────────│
│                          │
│    ┌──────────┐          │
│    │    👤    │          │
│    └──────────┘          │
│    code_ninja            │
│    Member since Aug 2026 │
│                          │
│ ┌──────────────────────┐ │
│ │ ✏️ Edit Profile       │ │
│ └──────────────────────┘ │
│                          │
│ ─── Stats ───────────── │
│                          │
│ Attempted    │ Correct   │
│     47       │    39     │
│              │           │
│ Accuracy     │ Streak    │
│    83%       │  🔥 12    │
│              │           │
│ Best Streak  │ Rank      │
│     24       │   #23     │
│                          │
│ ─── Categories ──────── │
│                          │
│ TypeScript    ████████░░ │
│ Node.js       ██████░░░░ │
│ NestJS        ████░░░░░░ │
│ SQL           ███░░░░░░░ │
│ Security      ██░░░░░░░░ │
│                          │
│ ─── Badges ──────────── │
│                          │
│ 🏆 First Fix            │
│ 🔥 7-Day Streak         │
│ 📚 10 Correct           │
│                          │
│ ─── Recent ──────────── │
│                          │
│ ✅ Missing Await    +120 │
│    TypeScript            │
│ ❌ Race Condition     +0 │
│    Distributed Systems   │
│ ✅ N+1 Query        +100 │
│    Databases             │
│                          │
└──────────────────────────┘
```

## Leaderboard (Mobile)

```
┌──────────────────────────┐
│ ← Back    Leaderboard    │
│──────────────────────────│
│                          │
│ [Daily][Weekly][All][🔥] │ ← scrollable tabs
│                          │
│ ─── August 2, 2026 ──── │
│                          │
│ 🥇 1. code_ninja  1240  │
│    3 correct · 🔥 12    │
│                          │
│ 🥈 2. bug_slayer  1180  │
│    2 correct · 🔥 8     │
│                          │
│ 🥉 3. refact_hero 1120  │
│    2 correct · 🔥 5     │
│                          │
│  4. debug_master  1050  │
│    2 correct · 🔥 3     │
│                          │
│  5. async_pro      980  │
│    1 correct · 🔥 21    │
│                          │
│──────────────────────────│
│ 6. type_wizard     920  │
│ 7. sql_ninja       880  │
│ 8. api_builder     840  │
│ 9. nest_pro        800  │
│ 10. code_cleaner   760  │
│                          │
└──────────────────────────┘
```

## Admin Challenge List (Desktop)

```
┌──────────────────────────────────────────────────────┐
│ 🐛 Bug Hunt Admin                                    │
├──────────┬───────────────────────────────────────────┤
│ Dashboard│ Challenge Management                       │
│ Challenges│                                          │
│  - List  │ Filter: [All Status ▾] [All Categories ▾]│
│  - Create│         [All Difficulties ▾]              │
│ Review   │                                          │
│ Calendar │ ┌────┬────────────┬────────┬────┬───────┐│
│ Categories│ │ ID │ Title      │ Status │ Diff │ Date  ││
│ Tags     │ ├────┼────────────┼────────┼────┼───────┤│
│ Reports  │ │ #1 │ Missing... │ PUB    │ MED │ Aug 2 ││
│ Users    │ │ #2 │ Race Con.. │ SCHED  │ HARD│ Aug 3 ││
│ Audit Log│ │ #3 │ N+1 Quer.. │ REV    │ MED │ —     ││
│ Settings │ │ #4 │ JWT Deco.. │ DRAFT  │ EASY│ —     ││
│          │ │ #5 │ Lost upd.. │ APPR   │ HARD│ Aug 5 ││
│          │ └────┴────────────┴────────┴────┴───────┘│
│          │                                          │
│          │ [+ Create Challenge]                      │
└──────────┴───────────────────────────────────────────┘
```

## Share Result Card (Social)

```
┌──────────────────────────┐
│ 🐛 Bug Hunt #12          │
│                          │
│ ✅ First attempt correct │
│ 🔥 5-day streak         │
│                          │
│ Category: TypeScript     │
│ Difficulty: Medium       │
│                          │
│ Can you spot the bug?    │
│ → bughunt.dev            │
└──────────────────────────┘
```

No answer revealed. Spoiler-safe by design.
