# A Five Focus — Product Architecture & Development Plan

**Status:** Proposal for approval. No application code has been written.
**Date:** 2026-12-16
**Scope of this document:** technical architecture, phased roadmap, directory structure, core database schema, visual design system, risks and platform limitations.

> **Version-sensitive claims.** Expo, React Native Skia, Reanimated, Rive and the iOS 26 glass APIs change quickly, and I cannot verify live package state from this environment. Every package named below is a _proposal_. Phase 0 starts by pinning a compatible set through `npx expo install` and recording the result in an ADR. Anything marked **(verify)** must be confirmed in a spike before we depend on it.

---

## Amendments after approval

Recorded here so the approved text above stays intact. Details in `docs/adr/`.

| #   | Amendment                                                                                                                                                                                        | ADR        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | Expo **SDK 58** (React Native 0.88, React 19.3, TypeScript 6) is the baseline; versions pinned.                                                                                                  | 0001       |
| 2   | Routes live in **`src/app/`**, not a root `app/` (§4).                                                                                                                                           | 0002       |
| 3   | `expo-blur` is **stable on Android** via `BlurTargetView`; Android keeps the tint fallback by choice for now, not by limitation (§2.15, §6.4).                                                   | 0003       |
| 4   | `Tabs` import is `expo-router/js-tabs`; Expo's native tabs are no longer marked unstable, so spike (e) stays open (§2.4).                                                                        | 0001, 0004 |
| 5   | Phase 0 spikes needing hardware are pending; no Skia go/no-go exists yet.                                                                                                                        | 0004       |
| 6   | Spike room is **12×12**, not 10×10: a 10×10 room cannot hold ~40 pieces at 50% fill (fits ~21–31), so the spike would not test the target load.                                                  | 0004       |
| 7   | Primary test devices are an iPhone 16 Pro Max and a Samsung Galaxy Tab; builds are EAS cloud builds (no Mac/PC). Test builds get a separate `.test` identity; production identifiers stay unset. | 0005       |

---

## 0. Repository inspection

| Finding                 | Detail                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| Repository you named    | `a-five-focus` — **not found** in the accounts this session can see.                                      |
| Closest match           | `AminoA5/A5-focus` (public), last pushed 2026-12-16 02:31 UTC — minutes before this session started.      |
| Contents                | **Empty.** Cloned it: "empty repository", branch `main` has no commits. No README, no config, no history. |
| Access this session has | Read-only (anonymous clone). It cannot push.                                                              |

**Consequences**

1. This is a greenfield project. Nothing to preserve or migrate.
2. Please confirm `AminoA5/A5-focus` is the intended repo, or tell me whether to rename it to `a-five-focus`. To commit anything I'll need push access (I can request it after approval).
3. Bundle identifiers (iOS bundle ID / Android package) are **permanent once published** — see open decisions (§8).

---

## 1. Guiding principles

1. **Local-first.** The app is fully usable offline and without an account. A student in a library with no signal must still run a timer, earn coins and decorate a room. The cloud is for backup, sync and multi-device — not a prerequisite.
2. **Separate the model from the renderer.** The room is stored as grid coordinates and item IDs. How it is drawn (2D, isometric, later 3D) is replaceable without migrating user data.
3. **Pure domain logic.** Timer state machine, reward formulas, planner, placement validation and sort order are plain TypeScript functions with no React or native imports. They are the most valuable and most testable code.
4. **No faked functionality.** Every feature is real, or visibly absent. Features that platforms don't allow are listed in §7 rather than approximated.
5. **Glass is an accent, not a material.** White opaque surfaces dominate; glass is reserved for floating chrome (§6.4).
6. **Smallest tool that works.** Where a dependency would be optional, I chose to omit it (e.g. no TanStack Query, no XState, no Storybook, no monorepo in v1).

---

## 2. Technical architecture

### 2.1 Stack

| Concern                         | Choice                                                                                             | Why                                                                       | Rejected / deferred                                                                                 |
| ------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Framework                       | **Expo (current stable SDK) + React Native, New Architecture**                                     | Config plugins, EAS Build/Update/Submit, dev builds                       | Bare RN: more native upkeep for no gain                                                             |
| Language                        | **TypeScript, `strict` + `noUncheckedIndexedAccess`**                                              |                                                                           |                                                                                                     |
| Routing                         | **Expo Router** (file-based, typed routes)                                                         | Required; deep links for free                                             |                                                                                                     |
| Local DB                        | **`expo-sqlite` + Drizzle ORM**                                                                    | Typed schema, migrations, live queries; one engine for everything durable | WatermelonDB (heavier), Realm (deprecated direction), AsyncStorage (not relational)                 |
| Key-value                       | `expo-sqlite/kv-store`                                                                             | No extra native dependency                                                | MMKV (fine, but one more module)                                                                    |
| Ephemeral state                 | **Zustand**                                                                                        | Tiny, selector-based, usable outside React                                | Redux Toolkit (more ceremony), XState (the timer machine is small enough for a reducer)             |
| Server state                    | **None in v1.** Only the sync engine talks to Supabase.                                            | Avoids double caching                                                     | TanStack Query — add later only for remote-only reads (e.g. leaderboards)                           |
| Backend                         | **Supabase** (Postgres, Auth, Edge Functions)                                                      | See §2.6                                                                  | Firebase (weaker relational model for planner/analytics)                                            |
| Rendering (room, rings, charts) | **`@shopify/react-native-skia`** + Reanimated + Gesture Handler                                    | See §2.11                                                                 | Plain Views (fine for MVP, weaker for lighting/shadows/depth), three.js/expo-gl, game-engine embeds |
| Animation                       | **Reanimated** (UI-thread)                                                                         |                                                                           |                                                                                                     |
| Lists                           | FlashList                                                                                          |                                                                           |                                                                                                     |
| Forms/validation                | react-hook-form + **zod** (zod also validates sync payloads and catalog JSON)                      |                                                                           |                                                                                                     |
| Dates                           | `date-fns` + `@date-fns/tz`                                                                        | Explicit time-zone handling matters here (§2.9)                           | Moment, Luxon                                                                                       |
| Images                          | `expo-image`                                                                                       | Caching, formats                                                          |                                                                                                     |
| Audio / haptics                 | `expo-audio`, `expo-haptics`                                                                       |                                                                           |                                                                                                     |
| Notifications                   | `expo-notifications` (local first, remote later)                                                   |                                                                           |                                                                                                     |
| Icons                           | Custom SVG set (`react-native-svg`), starting from an MIT duotone set (e.g. Phosphor)              | Identical on iOS and Android; SF Symbols aren't available on Android      | `expo-symbols` only for incidental iOS-native chrome                                                |
| Charts                          | `victory-native` (Skia-based) **(verify)** or small custom Skia charts                             | Skia is already a dependency                                              |                                                                                                     |
| Sheets                          | Expo Router / `react-native-screens` native `formSheet` with detents **(verify Android behavior)** | Native feel, fewer deps                                                   | `@gorhom/bottom-sheet` as fallback                                                                  |
| Crash reporting                 | Sentry (`@sentry/react-native`)                                                                    |                                                                           | Product analytics: deferred; privacy review first (students, possibly minors)                       |
| Package manager                 | npm                                                                                                | Zero friction with EAS                                                    |                                                                                                     |
| Quality                         | ESLint (flat, `eslint-config-expo`) + Prettier + `eslint-plugin-boundaries`                        | Enforces the feature dependency rule                                      |                                                                                                     |

**Build mode:** development builds (`expo-dev-client`) from day one. Expo Go is only a scratchpad — Sign in with Google/Apple, Live Activities and widgets need custom native code.

**Minimum OS (proposed):** iOS 17+, Android 8.0 (API 26)+, or the Expo SDK minimum if higher.

### 2.2 Layers and dependency rules

```
app/ (routes — thin)
  └─ features/*  (screens, feature components, feature state, feature data access)
       └─ domain/   pure TS, no React / no native imports
  └─ design-system/ (tokens, primitives, motion)
  └─ core/ (db, sync, supabase client, config, time, ids, logging)
  └─ platform/ (thin wrappers over iOS/Android-specific modules)
```

Rules (enforced by lint, not convention):

- `app/` files contain only route wiring: they import a screen from a feature and render it.
- A feature may import `core`, `design-system`, `platform`, and **another feature's `index.ts` only** (its public API). Never deep imports.
- `domain/` folders import nothing but types and other `domain/` code.
- Only `core/sync` imports the Supabase client for data. UI never calls Supabase directly.

### 2.3 State management

| Kind of state                                                             | Where it lives                                                                                                                                                               |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durable domain data (sessions, subjects, inventory, placed items, ledger) | **SQLite** — single source of truth, read through live queries                                                                                                               |
| Active timer                                                              | Pure reducer in a Zustand store; **persisted as one `active_session` row on each transition** (start/pause/resume/end) — not per tick — so a crash or force-quit can recover |
| Room editor (selection, drag preview, undo/redo)                          | Zustand store; committed to SQLite in **one transaction** when the user taps Done                                                                                            |
| UI chrome (sheet open, tab state)                                         | Local component state / Zustand                                                                                                                                              |
| Auth session                                                              | Supabase client + small store                                                                                                                                                |
| Preferences                                                               | SQLite `user_settings` (synced)                                                                                                                                              |

### 2.4 Navigation (Expo Router)

Five tabs — Home · **Focus** · Plan · Stats · Me — in a **floating tab bar** (custom, built on our `GlassSurface` primitive; see 6.4). I propose a custom bar rather than Expo's native tabs because it gives identical behavior on both platforms and full design control. Native tabs get automatic iOS 26 behavior; they were marked unstable at my last verification, so we evaluate them in Phase 0 **(verify)**.

```
Root Stack
├─ (onboarding)         welcome → goals → companion → permissions   (shown once)
├─ (tabs)               Home | Focus | Plan | Stats | Me
├─ session/[id]         full-screen focus session (immersive, hides tab bar)
├─ room/edit            full-screen editor (hides tab bar)
├─ shop                 formSheet
├─ study/…              subject, topic, lecture, assignment, exam detail
├─ account/…            sign-in, link account, delete account
└─ settings/…
```

Auth is **not** a gate. The user reaches the Home tab without an account. Sign-in is offered after a meaningful moment (first completed session, first purchase) and from Me.

### 2.5 Local persistence

- SQLite schema mirrors the cloud schema (same table/column names where possible) plus local-only tables: `sync_outbox`, `sync_state`, `active_session`, `device`.
- **Sync-ready from day one** (cheap now, painful to retrofit): client-generated UUIDs, `created_at`/`updated_at`, `deleted_at` soft-deletes, no autoincrement keys, `user_id` nullable locally until sign-in.
- Drizzle migrations run at app start before the first screen renders; migration tests run in CI against fixture databases from every previous schema version.
- Timestamps stored as UTC ISO strings. Each session also stores the user's IANA time zone and a derived `local_date` (see 2.9).

### 2.6 Supabase integration & sync strategy

**Environments:** `local` (Supabase CLI + Docker), `staging`, `production` — separate projects. Migrations live in `supabase/migrations`; TS types generated with `supabase gen types`. Only the **anon key** ships in the app (it is public by design; RLS is the security boundary). The service-role key never leaves server-side functions.

**Two classes of data**

| Class              | Examples                                                                                               | Write path                                                                                     | Conflict policy                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Plain entities** | subjects, topics, lectures, assignments, exams, tasks, plans, settings, rooms, placed items, companion | Generic outbox → batched upsert (RLS-protected)                                                | Last-write-wins per row (server arrival time). Soft deletes win over stale updates. Acceptable for one user on a few devices. |
| **Economy events** | completed focus sessions, purchases, room unlocks, achievement grants                                  | Dedicated `security definer` RPCs: `complete_focus_session`, `purchase_item`, `unlock_room`, … | **Append-only ledger with idempotency keys** — no conflicts by construction. Server result is authoritative.                  |

**Pull:** per table, `updated_at > cursor` (keyset on `(updated_at, id)`), paged. Because a long transaction can commit rows with an older `updated_at` than a cursor already past it, pulls use a **small overlap window** and idempotent upserts. No Realtime in v1 — single-user data refreshes on app foreground, after a push, and by pull-to-refresh.

**Optimistic economy:** the client writes its own ledger entries locally (key e.g. `session:{id}:coins`) so rewards feel instant. When the RPC returns, the server's entries replace local ones with the same key. If the server disagrees (formula version, daily cap), the server wins and the UI shows the corrected balance.

**Known weak spot:** two offline devices can spend the same coins. The server rejects the second purchase; the client must reconcile and show a clear message. Rare, but designed for rather than ignored.

**Escape hatch:** if the custom sync grows past ~1k lines or proves buggy in Phase 4, evaluate PowerSync (Supabase-supported) rather than extend our own. Decision gate recorded in the roadmap.

### 2.7 Authentication

- **Supabase Auth**, with tokens persisted via the documented encrypted-storage pattern (secret key in `expo-secure-store`, encrypted blob in storage — SecureStore alone has value-size limits). Start/stop token auto-refresh on `AppState` changes.
- Providers: **Sign in with Apple** (required by App Store rules whenever another third-party login is offered), **Google**, and **email one-time code** (6-digit OTP; avoids deep-link/magic-link complexity).
- **No anonymous accounts in v1.** The app runs account-less against local SQLite. On first sign-in, local rows are _adopted_ by the new `user_id` and pushed. If the account already holds cloud data (second device), the two sets are **unioned**: entities by UUID, ledger by idempotency key. This avoids the awkward anonymous→permanent identity-linking path, whose native-token support I can't confirm **(verify if we ever reconsider)**.
- **In-app account deletion** is mandatory for App Store review: `delete_my_account` Edge Function (service role) removes auth user; FK `on delete cascade` removes data.
- **Risk:** a user who never signs in and deletes the app loses everything. Mitigation: contextual backup prompts and an honest "Not backed up" indicator in Me.

### 2.8 Focus engine (timer)

- **Timestamp-based, never tick-counting.** JS timers don't run reliably in the background. State stores `startedAt`, `accumulatedPausedMs`, `phaseEndsAt`; remaining time is computed from the clock each render (UI refresh ~4×/s for the ring; text updates each second).
- **Pure reducer** `(state, event, now) → state`. Modes: Pomodoro 25/5, 50/10, 90/15, custom (focus, break, long-break, cycles). Events: `start`, `pause`, `resume`, `skipBreak`, `end`, `appBackgrounded`, `appForegrounded`, `tick`.
- **End-of-phase alert** = a _scheduled local notification_ created at start (and rescheduled on pause/resume), so it fires even if the app is suspended.
- **Interruptions — what we can and can't detect.** We detect _leaving the app_ (AppState `background`/`inactive` beyond a short grace period, default 10 s) and _manual pauses_. We **cannot** detect use of other apps or block them. Blocking requires iOS Screen Time/FamilyControls (Apple-approved entitlement + native code) or Android usage-access/accessibility permissions (Play-policy-sensitive). Out of scope for v1; if wanted later it's a separate risk-assessed project.
- **Live timer outside the app:** iOS Live Activity / Dynamic Island using a system-rendered countdown (`Text(timerInterval:)`), so it counts without app updates; Android ongoing notification with chronometer. Phase 6.
- Clock tampering: record device time at start; the server flags sessions whose start time disagrees with arrival time beyond a tolerance, and applies daily reward caps.

### 2.9 Rewards economy

- **Append-only `ledger_entries`** (XP and coins) with a unique idempotency key; balances are cached in `user_progress` and maintained by trigger. Coins can never go negative (CHECK constraint).
- **Rules are pure functions** in `features/rewards/domain` (initial numbers below are _tunable placeholders_, not final balance):
  - XP ≈ 2 per focused minute; coins ≈ 1 per 5 focused minutes; +completion bonus when a planned block finishes; sessions under ~5 minutes earn nothing; diminishing returns after a daily threshold to discourage grinding.
  - Level curve: `xpForLevel(n) ≈ 100 · n^1.5` (smooth early levels, slower later).
- **Day boundaries:** a "study day" ends at a user-configurable cutoff (default 04:00 local), using the IANA zone recorded _on the session_. A streak day = ≥ N focused minutes (default 10). Time zones, travel and DST are the classic source of streak bugs; the domain has dedicated tests.
- **No purchasable coins in v1.** Coins are earned only. This avoids store-policy exposure (virtual currency), loot-box concerns and issues with minor users. Revisit only with a deliberate monetization decision.
- Server re-validates in SQL: coins per session bounded by duration, daily caps, plausible timestamps. Client-side authority is tolerable while the app is single-player; **it must be hardened before any social/competitive feature** (leaderboards, gifting).

### 2.10 Intelligent study planner

**It is a deterministic, explainable algorithm — not an LLM and not "AI".** It will be labelled honestly in the UI.

1. Inputs: tasks (estimated minutes, due date, priority), exams (date, weight, linked topics), assignments (due, weight), user availability per day, completed/skipped history, topic confidence.
2. Score each open task: `urgency` (days to deadline vs remaining effort) × `weight` × `confidence gap` × `spaced-review decay`.
3. Greedy allocation into today's available minutes in focus-block-sized chunks, mixing subjects to avoid fatigue; hard deadlines pre-empt.
4. **Re-plan** on: missed entries (roll over, with rising priority), new/changed deadlines, early completion (pull next task forward), and at day rollover.
5. Every entry carries a "why is this here?" string produced by the scorer.
6. Lives in `features/planner/domain`, covered by example tests and **property-based tests** (never plans beyond available minutes; never schedules past a deadline when avoidable; deterministic for fixed input).

An optional LLM layer (e.g. natural-language task entry, summaries) would be a separate Edge Function and a separate decision; it is not needed for the planner to work.

### 2.11 Virtual home — rendering approach

**Options considered**

|                         | A. RN Views + Reanimated                    | **B. Skia canvas + pre-rendered isometric sprites (recommended)** | C. Real 3D (three.js / R3F on expo-gl) | D. Embedded engine (Unity/Godot)              |
| ----------------------- | ------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------- | --------------------------------------------- |
| Visual ceiling          | Medium; no real lighting/shadow compositing | High: soft shadows, tints, day/night, glows, one GPU surface      | Highest, but art/perf cost large       | Highest                                       |
| Perf on low-end Android | Good for ≲40 items                          | Good if atlased; needs a spike                                    | Risky                                  | Heavy                                         |
| Binary / complexity     | Lowest                                      | Moderate (Skia is already used for rings/charts)                  | High                                   | Very high; fights Expo, nav and notifications |
| Art cost                | 2D sprites                                  | 2D sprites (can be Blender-rendered for a 3D look)                | 3D models + rigs + LODs                | 3D                                            |
| Hit-testing / editor    | Per-view gestures                           | Grid math + gesture on one surface                                | Raycasting                             |                                               |
| Verdict                 | Fallback if Skia spike disappoints          | **Start here**                                                    | Revisit only after product-market fit  | Reject                                        |

**Design (renderer-agnostic core)**

1. `home/domain` — pure TS: 2:1 isometric projection (grid ↔ screen, both directions), occupancy grid, footprint rotation (0–3), placement validation (bounds, collisions, wall vs floor vs surface), depth sorting (topological sort — correct for multi-tile pieces, recomputed only when the layout changes, never per frame), and companion pathfinding (BFS/A* over free tiles).
2. `home/editor` — Zustand store: mode (view/edit), selection, drag preview with valid/invalid state, undo/redo, transactional save.
3. `home/render` — Skia `Canvas`: floor/walls, sprite layer (atlased), shadows, ambient tint, companion layer. A Gesture Handler layer maps pan/pinch/tap/long-press into grid coordinates on the UI thread; JS is only touched on commit.
4. `home/ui` — normal RN overlays: glass toolbar, inventory drawer, shop.

**Features this supports from day one:** buy/place/move/rotate/store items; wall decor; floor/wallpaper swaps; additional rooms (room templates with grid sizes); room _expansion_ (grid growth); unlock rules by level/achievement/coins; the companion walking and sitting in the room.

**Accessibility:** a drag-only editor is unusable with VoiceOver/TalkBack. The editor includes a non-gesture mode (select item → choose tile / nudge buttons), and items are exposed as accessibility elements.

**Performance targets (targets, not measured):** 60 fps drag on a mid-range Android; scene rebuild < 5 ms for 60 items; decoded sprite memory ≲ 40 MB.

**Decision gate (Phase 0):** a 3–5 day spike renders a 10×10 room with ~40 sprites, drag/snap and a depth-sorted animated companion, benchmarked on a real low/mid Android device and an older iPhone. If Skia misses targets, fall back to option A behind the same `RoomRenderer` interface.

**3D later?** Possible without data migration (the model is grid + IDs). Until then, a Blender-rendered isometric sprite pipeline gives a "3D look" at 2D cost.

### 2.12 Virtual companion

- **Original character** (concept direction needed from you — §8). Mood is **derived, not stored**: computed from recent activity (session today, streak, time since last session, plan completion, time of day). It is a deterministic mapping, and will not be presented as sentient or AI.
- **Inside the room it must be drawn by Skia in the same depth-sorted pass as furniture** — otherwise it can't walk _behind_ a sofa. A native Rive/Lottie view floats above the canvas and breaks depth. So: **sprite-sheet animations** (idle, walk ×4 directions, sit, sleep, celebrate, worried) via Skia atlas drawing.
- Elsewhere (timer screen, celebrations) the same sprite animations are reused first, to keep one art pipeline. Rive state-machine animation is a later enhancement if the richer expression is worth a second pipeline **(verify RN runtime maturity then)**.
- Persisted: name, species, equipped outfit, bond XP.

### 2.13 Notifications & accountability

- **Local notifications are the backbone:** session/phase end, planned-block reminders, streak-at-risk, exam countdowns. They work offline and need no server.
- Platform limits that shape the design: iOS keeps only **64 pending** local notifications (we schedule a rolling window and refill on app open/background fetch); Android 13+ needs the runtime `POST_NOTIFICATIONS` permission; exact-alarm permissions on Android 12+/14 are Play-policy-restricted — use inexact scheduling unless Play eligibility is confirmed; some Android OEMs kill background work aggressively.
- **Remote push** (APNs/FCM via Expo push service) is only needed for server-originated nudges; defer to the accountability-partner phase.
- **"Accountability" is ambiguous in the brief.** v1 scope: _self_-accountability (commitments, streaks, missed-plan nudges, weekly summary). _Partner/friend_ accountability needs a social graph, privacy controls and abuse handling — a separate feature (§8).
- Permission asked in context ("Remind me when my focus block ends?"), never cold at launch.

### 2.14 Analytics

Computed **locally** from `focus_sessions` with SQL aggregates over `local_date`: daily/weekly/monthly focused time, subject breakdown, session counts, average session length, interruption rate, streaks, goal attainment, best time of day. Works offline, no server cost, no data leaves the device for stats. Product-usage analytics (separate from study stats) is deferred pending a privacy decision.

### 2.15 iOS / Android platform-specific modules

| Capability             | iOS                                                                                                     | Android                                                                               | Phase        |
| ---------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------ |
| Glass surfaces         | iOS 26+: native glass effect (`expo-glass-effect`) **(verify)**; iOS < 26: blur + white tint + hairline | Tinted near-opaque white + gradient hairline (blur only for static backdrops)         | 0            |
| Live timer             | Live Activity / Dynamic Island (Swift extension via config plugin, e.g. Expo Apple Targets)             | Ongoing notification w/ chronometer (small Expo module or library; check maintenance) | 6            |
| Home-screen widgets    | WidgetKit (SwiftUI; App Group shared data)                                                              | Glance / AppWidget (Kotlin; shared prefs)                                             | 6 (optional) |
| Sign-in                | Sign in with Apple, Google                                                                              | Google (Credential Manager), email OTP                                                | 4            |
| Haptics                | Rich (Core Haptics via `expo-haptics`)                                                                  | Coarser — tuned separately                                                            | 0            |
| Notifications          | Provisional/standard authorization                                                                      | Channels (focus, plan, streak), runtime permission API 33+                            | 1            |
| Background reliability | Suspends app; rely on timestamps + scheduled notifications                                              | Doze/OEM killers; same strategy; foreground-service only if truly required            | 1            |
| Keep awake             | `expo-keep-awake` (optional setting)                                                                    | same                                                                                  | 1            |
| App icon               | Layered icon for iOS 26 (Icon Composer asset)                                                           | Adaptive + monochrome themed icon                                                     | 6            |

Platform code sits behind `src/platform/*` interfaces so features never branch on `Platform.OS` directly.

### 2.16 Testing strategy

| Level               | Tools                                                                                                                    | What                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit (most tests)   | Jest (`jest-expo`), fast-check                                                                                           | Timer reducer (with injected clock), rewards, level curve, streak/day boundaries (DST, time zones), planner, placement/collision/depth sort, sync merge logic, zod schemas |
| Component           | React Native Testing Library                                                                                             | Forms, shop flows, editor toolbar, accessibility labels                                                                                                                    |
| Data                | In-memory SQLite (e.g. better-sqlite3 via a repository interface) + migration fixtures                                   | Every migration from every prior schema version                                                                                                                            |
| Database (server)   | `supabase test db` (pgTAP)                                                                                               | RLS (user A cannot read/write user B), RPC idempotency, coin non-negativity, inventory ≥ placed                                                                            |
| E2E                 | **Maestro** (YAML flows on simulators/emulators)                                                                         | Onboarding → focus session → coins → buy → place; offline/online round trip                                                                                                |
| Performance         | Manual profiling checklist on a reference low-end Android + older iPhone; frame-time budget assertions in the room spike | Drag FPS, memory, cold start                                                                                                                                               |
| Manual              | TestFlight / Play internal testing                                                                                       | Background timer in real conditions (locked screen, Doze), notification delivery                                                                                           |
| CI (GitHub Actions) | typecheck, lint (incl. boundaries), unit, pgTAP; EAS preview builds on demand                                            | Required on every PR                                                                                                                                                       |

### 2.17 Build, release, security & privacy

- EAS profiles: `development`, `preview`, `production`; EAS Update channels per environment; EAS Submit to TestFlight / Play internal.
- **Privacy:** this is a study app that students — possibly minors — will use. Decide the minimum age _before_ building auth (COPPA / GDPR-K / store kids policies change requirements materially). Prepare Apple App Privacy answers + privacy manifest, Google Play Data Safety form, a privacy policy, account deletion, and data export.
- Secrets: none in the client except the anon key and public IDs. `.env` files git-ignored; EAS secrets for CI.
- All Supabase tables have RLS enabled; no table is world-writable; catalog tables are read-only to clients.

---

## 3. Phased implementation roadmap

Effort is **relative** (S/M/L), not calendar time. Each phase ends with something real and usable, plus explicit exit criteria. The sync-ready schema rules (§2.5) apply from Phase 1.

| Phase     | Name                         | Effort | Delivers                                                                                                                                                                                                                                                                                                                                                            | Exit criteria                                                                                                                                    |
| --------- | ---------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **0**     | Foundations & spikes         | M      | Expo project, strict TS, lint/boundaries, CI, EAS dev builds, design tokens + primitives (`GlassSurface`, button, text, card), ADR log. **Spikes:** (a) Skia iso room + drag + depth-sorted sprite companion on a low-end Android; (b) glass fallback on iOS 26 / iOS 17 / Android; (c) background timer accuracy; (d) font specimen; (e) native tabs vs custom bar | ADRs for each spike with measured numbers; go/no-go on Skia                                                                                      |
| **1**     | Local focus core             | M      | Onboarding (no account), SQLite + migrations, minimal subjects, **real focus timer** (all modes), session history, interruptions, local notifications, settings                                                                                                                                                                                                     | Timer correct across lock/background/kill/recovery; migration tests pass; usable single-player app                                               |
| **2**     | Rewards + Home v1            | **L**  | Ledger, XP/levels/coins, catalog (bundled + seeded), shop, **room renderer + placement editor** (1 room, ~25 launch items), inventory, companion in-room (idle/walk/celebrate), rewards on session end                                                                                                                                                              | Buy → place → move → persist works offline; drag meets frame targets; editor has accessible non-drag mode                                        |
| **3**     | Study management + Analytics | M      | Topics, lectures, assignments, exams; tasks; sessions tagged to subject/task; daily/weekly/monthly stats                                                                                                                                                                                                                                                            | Stats match hand-calculated fixtures incl. DST/time-zone cases                                                                                   |
| **4**     | Accounts + Supabase sync     | L      | Auth (Apple/Google/email OTP), full schema + RLS + RPCs, sync engine, local-data adoption/union, account deletion, backup indicator                                                                                                                                                                                                                                 | pgTAP RLS suite green; two-device round trip test; offline-then-online; account deletion verified. **Gate:** keep custom sync vs adopt PowerSync |
| **5**     | Adaptive planner             | M      | Plan generation, re-planning, explanations, Plan tab                                                                                                                                                                                                                                                                                                                | Property tests green; planner never over-allocates; deterministic                                                                                |
| **6**     | Platform polish              | M–L    | Live Activity + Android ongoing notification, optional widgets, sound design, haptics pass, accessibility audit (VoiceOver/TalkBack, Dynamic Type, Reduce Motion/Transparency), Android parity pass, perf pass                                                                                                                                                      | Audit checklist complete; no P1 a11y issues                                                                                                      |
| **7**     | Beta & launch                | M      | Rooms 2–3, achievements, App Store / Play assets, privacy forms, TestFlight + Play closed testing, crash/ANR triage                                                                                                                                                                                                                                                 | Store-review checklist satisfied; stable crash-free rate over beta                                                                               |
| **Later** | v1.x                         | —      | Accountability partners, remote push, more rooms/seasonal items, dark mode, Rive companion, optional 3D                                                                                                                                                                                                                                                             | Separate proposal each                                                                                                                           |

**Why this order:** the timer is the product's foundation; the room is the differentiator _and_ the highest technical risk, so it is validated in Phase 0/2, before study management and sync. Sync comes after the data model has stabilized, but the schema is sync-ready from the start so Phase 4 is additive.

---

## 4. Proposed directory structure

```
a-five-focus/
├── app/                                  # Expo Router — routes only, thin
│   ├── _layout.tsx                       # providers, fonts, DB init gate, splash
│   ├── +not-found.tsx
│   ├── (onboarding)/
│   │   ├── welcome.tsx  goals.tsx  companion.tsx  permissions.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx                   # floating glass tab bar
│   │   ├── index.tsx                     # Home (room)
│   │   ├── focus.tsx  plan.tsx  stats.tsx  me.tsx
│   ├── session/[id].tsx                  # immersive timer
│   ├── room/edit.tsx                     # editor
│   ├── shop/index.tsx                    # formSheet
│   ├── study/
│   │   ├── subject/[id].tsx  topic/[id].tsx  lecture/[id].tsx
│   │   ├── assignment/[id].tsx  exam/[id].tsx
│   ├── account/  sign-in.tsx  link.tsx  delete.tsx
│   └── settings/
├── src/
│   ├── features/
│   │   ├── focus/        { index.ts, screens/, components/, domain/ (timer reducer), data/, store/, __tests__/ }
│   │   ├── study/        { subjects, topics, lectures, assignments, exams, tasks }
│   │   ├── planner/      { domain/ (scoring, allocation, replan), data/, screens/ }
│   │   ├── home/         { domain/ (iso math, grid, collision, depth sort, pathfinding),
│   │   │                   editor/, render/ (Skia scene, sprite atlas, gestures), shop/, data/, ui/ }
│   │   ├── companion/    { domain/ (mood derivation), render/, data/ }
│   │   ├── rewards/      { domain/ (xp, coins, levels, streaks, achievements), data/ (ledger) }
│   │   ├── analytics/    { queries/, components/ (charts), screens/ }
│   │   ├── notifications/{ scheduler/, permissions/, windowing (64-limit) }
│   │   ├── profile/      { settings, preferences }
│   │   └── auth/         { providers/, session store, account deletion }
│   ├── core/
│   │   ├── db/           # expo-sqlite + drizzle schema, migrations, client
│   │   ├── sync/         # outbox, pull/push, merge, RPC clients
│   │   ├── supabase/     # client, generated types
│   │   ├── time/         # clock (injectable), study-day, time zones
│   │   ├── config/  ids/  logging/  errors/
│   ├── design-system/
│   │   ├── tokens/       # color, type, spacing, radius, shadow, motion
│   │   ├── primitives/   # Text, Button, Card, GlassSurface, Chip, Sheet, Icon
│   │   ├── motion/       # spring presets, haptic map, reduce-motion helpers
│   │   └── icons/
│   ├── platform/         # interfaces + ios/android implementations
│   │   ├── live-activity/  widgets/  glass/  haptics/  notifications-channels/
│   └── shared/           # small cross-cutting utilities/types
├── content/                              # single source of truth for static game data
│   ├── catalog/  items.json  rooms.json  achievements.json
│   └── sprites/  (source art → build step → atlases)
├── assets/                               # fonts, images, atlases, sounds
├── modules/                              # local Expo native modules, if needed
├── supabase/
│   ├── migrations/  functions/  seed.sql  tests/ (pgTAP)  config.toml
├── scripts/                              # codegen: content → SQL seed + TS; atlas packing
├── e2e/                                  # Maestro flows
├── docs/  architecture.md  adr/
├── app.config.ts  eas.json  tsconfig.json  eslint.config.js  .github/workflows/
```

`content/catalog/*.json` is the **single source of truth** for item prices, footprints and unlock rules; a script generates the seed migration and the bundled TS data, so client and server cannot drift.

---

## 5. Core database schema

Design-level Postgres DDL (Supabase). It will become numbered migrations with pgTAP tests. Conventions: `text + CHECK` instead of enums (easier to evolve); UUID PKs generated client-side; `updated_at` maintained by a server trigger; soft deletes on mutable entities; every user table has `user_id` and RLS.

```sql
-- ============ identity & settings ============
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '',
  timezone text not null default 'UTC',                 -- IANA
  locale text,
  age_band text check (age_band in ('13_15','16_17','18_plus')),  -- minimum age TBD (§8)
  daily_goal_minutes int not null default 120 check (daily_goal_minutes between 5 and 1440),
  study_day_cutoff time not null default '04:00',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  default_mode text not null default 'pomodoro'
    check (default_mode in ('pomodoro','fifty_ten','ninety_fifteen','custom')),
  custom_focus_min int, custom_break_min int, long_break_min int,
  cycles_before_long_break int not null default 4,
  auto_start_next boolean not null default false,
  keep_awake boolean not null default true,
  sound_enabled boolean not null default true,
  haptics_enabled boolean not null default true,
  reminders_enabled boolean not null default false,
  quiet_hours_start time, quiet_hours_end time,
  updated_at timestamptz not null default now()
);

create table devices (
  id uuid primary key,                                  -- client-generated
  user_id uuid not null references auth.users on delete cascade,
  platform text not null check (platform in ('ios','android')),
  app_version text, push_token text,
  last_seen_at timestamptz not null default now()
);

-- ============ study management ============
-- common columns on every synced entity below:
--   id uuid pk, user_id uuid not null default auth.uid() references auth.users on delete cascade,
--   created_at, updated_at (server trigger), deleted_at  + index (user_id, updated_at)

create table subjects (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  name text not null, color text not null, icon text,
  sort_order int not null default 0, archived_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table lectures (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  subject_id uuid not null references subjects,
  title text not null, held_at timestamptz,
  status text not null default 'planned' check (status in ('planned','attended','missed','reviewed')),
  notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table topics (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  subject_id uuid not null references subjects,
  parent_id uuid references topics,                      -- hierarchy
  lecture_id uuid references lectures,                   -- where it was introduced
  title text not null,
  status text not null default 'not_started'
    check (status in ('not_started','learning','reviewing','mastered')),
  confidence smallint check (confidence between 0 and 4),
  sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table assignments (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  subject_id uuid not null references subjects,
  title text not null, due_at timestamptz not null,
  estimated_minutes int, weight_pct numeric(5,2),
  status text not null default 'todo' check (status in ('todo','in_progress','submitted','graded')),
  notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table exams (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  subject_id uuid not null references subjects,
  title text not null, starts_at timestamptz not null,
  duration_minutes int, location text, weight_pct numeric(5,2),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table exam_topics (
  exam_id uuid not null references exams, topic_id uuid not null references topics,
  user_id uuid not null references auth.users on delete cascade,
  updated_at timestamptz not null default now(), deleted_at timestamptz,
  primary key (exam_id, topic_id)
);

-- the unit of work the planner schedules
create table tasks (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  subject_id uuid references subjects, topic_id uuid references topics,
  lecture_id uuid references lectures, assignment_id uuid references assignments, exam_id uuid references exams,
  title text not null,
  kind text not null default 'study' check (kind in ('study','review','assignment','practice','custom')),
  estimated_minutes int not null check (estimated_minutes > 0),
  due_on date, priority smallint not null default 2 check (priority between 1 and 3),
  status text not null default 'todo' check (status in ('todo','in_progress','done','skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table plan_days (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  plan_date date not null, available_minutes int not null,
  generated_at timestamptz not null, generator_version text not null,
  updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, plan_date)
);

create table plan_entries (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  plan_day_id uuid not null references plan_days, task_id uuid not null references tasks,
  position int not null, planned_minutes int not null,
  reason text,                                           -- "why is this here?"
  status text not null default 'planned' check (status in ('planned','done','skipped','rolled_over')),
  updated_at timestamptz not null default now(), deleted_at timestamptz
);

-- ============ focus ============
create table focus_sessions (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  device_id uuid references devices,
  subject_id uuid references subjects, task_id uuid references tasks,
  run_id uuid,                                           -- groups Pomodoro cycles
  mode text not null check (mode in ('pomodoro','fifty_ten','ninety_fifteen','custom')),
  planned_focus_seconds int not null, planned_break_seconds int not null default 0,
  started_at timestamptz not null, ended_at timestamptz,
  focused_seconds int not null default 0,
  status text not null check (status in ('completed','abandoned')),
  tz text not null, local_date date not null,            -- study-day, in the user's zone at the time
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on focus_sessions (user_id, local_date);

create table focus_interruptions (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  session_id uuid not null references focus_sessions on delete cascade,
  kind text not null check (kind in ('left_app','manual_pause')),
  started_at timestamptz not null, ended_at timestamptz
);

-- ============ economy (append-only; written only via RPC) ============
create table ledger_entries (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  currency text not null check (currency in ('xp','coins')),
  delta int not null,
  reason text not null check (reason in
    ('focus_session','task_done','daily_goal','achievement','purchase','refund','adjustment')),
  ref_type text, ref_id uuid,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create table user_progress (                              -- cache, maintained by trigger
  user_id uuid primary key references auth.users on delete cascade,
  xp_total bigint not null default 0, level int not null default 1,
  coins_balance int not null default 0 check (coins_balance >= 0),
  streak_current int not null default 0, streak_best int not null default 0,
  last_study_date date, updated_at timestamptz not null default now()
);

-- ============ content (read-only to clients, seeded from content/catalog/*.json) ============
create table catalog_items (
  id text primary key,                                   -- stable slug
  kind text not null check (kind in
    ('furniture','wall_decor','floor','wallpaper','rug','plant','companion_outfit')),
  name text not null, category text not null,
  price_coins int not null check (price_coins >= 0),
  unlock_level int not null default 1, unlock_achievement_id text,
  placement text not null check (placement in ('floor','wall','surface')),
  footprint_w smallint not null default 1, footprint_d smallint not null default 1,
  rarity text not null default 'common', asset_key text not null,
  is_active boolean not null default true, sort_order int not null default 0
);

create table room_templates (
  id text primary key, name text not null,
  grid_w smallint not null, grid_d smallint not null,
  unlock_level int not null default 1, price_coins int not null default 0,
  asset_key text not null
);

create table achievement_defs (
  id text primary key, name text not null, description text not null, category text not null,
  goal int not null, reward_xp int not null default 0, reward_coins int not null default 0,
  reward_item_id text references catalog_items, hidden boolean not null default false
);

-- ============ user collection & home ============
create table inventory_items (                            -- written only by purchase/grant RPCs
  user_id uuid not null references auth.users on delete cascade,
  item_id text not null references catalog_items,
  quantity int not null check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table user_rooms (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  template_id text not null references room_templates,
  name text not null, wallpaper_item_id text references catalog_items, floor_item_id text references catalog_items,
  expansion_level smallint not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

create table placed_items (
  id uuid primary key, user_id uuid not null references auth.users on delete cascade,
  room_id uuid not null references user_rooms, item_id text not null references catalog_items,
  grid_x smallint not null, grid_y smallint not null,
  rotation smallint not null default 0 check (rotation between 0 and 3),
  wall_side text check (wall_side in ('left','right')),           -- wall items only
  parent_placed_id uuid references placed_items,                  -- item on a surface
  updated_at timestamptz not null default now(), deleted_at timestamptz
);
-- trigger: count(placed_items per item_id, not deleted) <= inventory_items.quantity

create table companions (
  user_id uuid primary key references auth.users on delete cascade,
  species_id text not null, name text not null,
  equipped jsonb not null default '{}',                  -- slot -> catalog item id (zod-validated)
  bond_xp int not null default 0,
  updated_at timestamptz not null default now()
);

create table user_achievements (
  user_id uuid not null references auth.users on delete cascade,
  achievement_id text not null references achievement_defs,
  progress int not null default 0, unlocked_at timestamptz,
  primary key (user_id, achievement_id)
);
```

**Row Level Security** (pattern applied to every user table; the `(select …)` wrapper is the Supabase-recommended form for query-plan caching):

```sql
alter table subjects enable row level security;
create policy "owner full access" on subjects for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- ledger_entries, user_progress, inventory_items: SELECT policy only; writes via RPC.
-- catalog_items, room_templates, achievement_defs: SELECT for authenticated; no writes.
```

**Server functions**

| Function                                                     | Purpose                                                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `complete_focus_session(session jsonb, interruptions jsonb)` | Idempotent insert; validates plausibility; computes XP/coins; writes ledger; returns progress |
| `purchase_item(item_id text, idempotency_key text)`          | Checks level/achievement unlock + balance; ledger debit; inventory increment; atomic          |
| `unlock_room(template_id text, idempotency_key text)`        | Same for rooms                                                                                |
| `evaluate_achievements()`                                    | Grants unlocked achievements + rewards (idempotent)                                           |
| `delete_my_account` (Edge Function, service role)            | Required by App Store; cascades                                                               |

**Local SQLite** mirrors these tables (SQLite types) plus: `sync_outbox(id, table, op, row_id, payload, created_at, attempts)`, `sync_state(table, cursor)`, `active_session(...)`, `device(id, ...)`. Catalog tables are populated from the bundled content JSON, not synced.

---

## 6. Visual design system

_Hex values below are the starting palette; contrast ratios quoted are approximate calculations to be re-verified in design tooling._

### 6.1 Principles

White is the dominant background. Blue is the brand. Warm cozy accents live **inside the illustrated world**, not the UI chrome. Content surfaces are opaque; glass is for floating controls only. Motion is quick, springy and never blocks the user.

### 6.2 Color tokens

| Token                             | Hex                                                               | Use                                                                                             |
| --------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `white`                           | `#FFFFFF`                                                         | Base background                                                                                 |
| `ice-50` / `ice-100` / `ice-200`  | `#F5FAFF` / `#EAF4FF` / `#D6EAFF`                                 | Soft surfaces, section fills, skeletons                                                         |
| `sky-300` / `sky-400` / `sky-500` | `#9CCBFF` / `#6DB3FF` / `#3F9BFF`                                 | Illustration, gradients, decorative fills (white text on `sky-500` fails contrast — fills only) |
| `blue-600`                        | `#1A6FDB`                                                         | Primary buttons (white text ≈ 4.8:1)                                                            |
| `blue-700`                        | `#1763C7`                                                         | Accent text on white (≈ 5.8:1), pressed state                                                   |
| `ink-900`                         | `#0B1B33`                                                         | Primary text                                                                                    |
| `ink-600`                         | `#4A5B75`                                                         | Secondary text (≈ 6.9:1 on white)                                                               |
| `ink-400`                         | `#8393AD`                                                         | Decorative / disabled only (fails body contrast)                                                |
| `line`                            | `#E6EEF9`                                                         | Hairlines, card borders                                                                         |
| `success` / `warning` / `danger`  | `#2EBD85` / `#FFB020` / `#F0506E`                                 | Semantic                                                                                        |
| `coin` / `xp`                     | `#FFC94D` / `#6C7CFF`                                             | Currency and progress                                                                           |
| Cozy accents (illustration only)  | wood `#E8D5B7`, butter `#FFE9A8`, blush `#FFD6DE`, mint `#CFF3E3` | Furniture, plants, companion                                                                    |

**Gradients:** `sky` (`#FFFFFF → #EAF4FF → #CFE6FF`, screen backdrops), `azure` (`#6DB3FF → #3F7BFF`, hero buttons/ring), `glow` (radial `sky-300` @ 30% → transparent, behind the timer and room).
**Dark mode:** not in v1 (white-dominant brief). Tokens are semantic (`surface`, `textPrimary`, …) so dark can be added without touching screens.

### 6.3 Typography

- **UI + display:** one rounded-friendly geometric sans bundled for **both** platforms so layouts match. Shortlist for a Phase 0 on-device specimen: **Figtree**, Plus Jakarta Sans, Nunito. SF Pro stays out as a bundled font (platform-licensed; unavailable on Android). The pick must support **tabular numerals** for the timer.
- Scale (pt): Timer 88/96 (tabular, semibold) · Large Title 34/41 · Title 1 28/34 · Title 2 22/28 · Headline 17/22 semibold · Body 17/22 · Callout 16/21 · Subhead 15/20 · Footnote 13/18 · Caption 12/16.
- Dynamic Type / font scaling supported; constrained elements (tab labels, chips, timer) cap with `maxFontSizeMultiplier`.

### 6.4 Liquid Glass usage rules

**Allowed:** floating tab bar, room-editor toolbar, currency chips (coins/XP), timer control cluster over illustration, sheet grabber/header strips, icon tiles.
**Not allowed:** list rows, forms, text-heavy cards, settings, analytics panels — these are opaque white with a `line` hairline.

`GlassSurface` is one primitive with three implementations behind it:

| Platform | Implementation                                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| iOS 26+  | Native glass effect with subtle blue tint **(verify API)**                                                                         |
| iOS < 26 | Blur (medium) + white 55% overlay + 1 px inner highlight `rgba(255,255,255,.7)` + soft shadow                                      |
| Android  | White ~88% tint + gradient hairline + soft shadow. Live blur only over _static_ backdrops; never blur over the animating Skia room |

Guardrails: ≤ 3 glass surfaces per screen; honor **Reduce Transparency** (opaque fallback) and **Reduce Motion**; verify text contrast over the actual illustrated backdrops, not just flat colors.

### 6.5 Spacing, shape, elevation

- 4 pt grid: `4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56`. Screen padding 20.
- Radii: `8 · 12 · 16 · 20 · 28`, sheets 36, pills full. Prefer continuous (squircle-style) corners on iOS.
- Elevation (blue-tinted shadows, `#1F4B99`): `e1` y2 blur8 @8% · `e2` y6 blur20 @12% · `e3` y12 blur32 @16%.

### 6.6 Motion & haptics

Spring presets (Reanimated): `snappy` {damping 18, stiffness 220}, `gentle` {20, 120}, `bouncy` {12, 180}. Durations: 120 / 200 / 320 / 480 ms. Interactions: press scale 0.97; furniture pick-up lifts (scale ≈ 1.06 + larger shadow) and shows a green/red ghost for valid/invalid tiles; coin burst on reward; timer ring is a Skia gradient arc; companion reacts on session end.

| Moment                      | Haptic               |
| --------------------------- | -------------------- |
| Tab change / toggle         | selection            |
| Furniture snaps to tile     | light impact         |
| Invalid placement           | rigid impact         |
| Session complete / purchase | success notification |

All motion has a reduced-motion equivalent (fades, no springs).

### 6.7 Illustration & iconography

- **Style:** soft, rounded, gently dimensional vector/rendered look; light from top-left; consistent 2:1 isometric camera; pale-blue-and-white rooms with warm wood/butter/blush accents; subtle ambient tint for time of day.
- **Art pipeline (the project's largest non-code dependency):** furniture and rooms authored as Blender-rendered or hand-illustrated isometric sprites with one shared light rig, exported at 3×, packed into atlases by script. Each item records footprint, anchor point and shadow offset in `content/catalog`.
- **Companion:** original character; sprite sheets for each state/direction. Concept directions to be chosen by you (§8).
- **Icons:** custom rounded duotone SVG set; "glass tile" treatment for primary navigation and feature icons.
- Until real art exists, placeholder sprites will be **clearly marked placeholders**, never presented as final.

---

## 7. Technical risks & platform limitations

| #   | Risk / limitation                                                                                                                   | Severity | Mitigation                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------- |
| 1   | **Art volume and consistency** — a premium furniture/room/companion library is a large illustration project; code can't substitute  | High     | Decide art source early (§8); one shared render rig; ship a small excellent launch set (~25 items, 1 room)        |
| 2   | **Room performance / depth correctness** on low-end Android; multi-tile depth-sort bugs; hit-testing                                | High     | Phase 0 spike with go/no-go; topological sort; atlasing; renderer behind an interface with Views fallback         |
| 3   | **Background timer reliability** — iOS suspends; Android Doze/OEM killers                                                           | High     | Timestamp-based timer + scheduled notifications; recovery from `active_session`; real-device lock/kill tests      |
| 4   | **Sync correctness** — LWW overwrites, missed rows on pull, double-spend across offline devices                                     | High     | Append-only ledger + idempotency keys; overlap-window pulls; pgTAP + two-device tests; PowerSync decision gate    |
| 5   | **Economy tampering** (client time/state edits)                                                                                     | Medium   | Server validation and caps; harden fully before any social/competitive feature                                    |
| 6   | **Minors / privacy law** (COPPA, GDPR-K, store kids policies)                                                                       | High     | Decide minimum age before auth; privacy policy, data export, in-app deletion, privacy manifest + Play Data Safety |
| 7   | **Store policy:** Sign in with Apple, account deletion, exact-alarm and foreground-service restrictions, virtual-currency IAP rules | Medium   | Designed in (§2.7, 2.13, 2.9); no purchasable coins in v1                                                         |
| 8   | **Liquid Glass** only exists on iOS 26+; Android has no equivalent; Expo's glass APIs may still be evolving                         | Medium   | `GlassSurface` abstraction with real fallbacks; design reviewed on all three tiers                                |
| 9   | **Expo/RN ecosystem churn** — Skia/Reanimated/Worklets version coupling, SDK upgrades every few months                              | Medium   | Pin through `expo install`, upgrade on a schedule, CI builds on every dependency bump                             |
| 10  | **Live Activity / widgets need native Swift/Kotlin** and can't be driven per-second from JS                                         | Medium   | System-rendered countdown; phase 6; keep out of critical path                                                     |
| 11  | **Can't block other apps or detect their usage** without Screen Time/accessibility permissions                                      | Medium   | v1 defines "interruption" as leaving our app; documented in-product; no pretending                                |
| 12  | **iOS 64-pending-notification cap**; permission denial                                                                              | Medium   | Rolling window; contextual permission ask; app works without notifications                                        |
| 13  | **Time zones/DST/study-day edge cases** corrupt streaks and stats                                                                   | Medium   | `local_date` + IANA zone stored per session; dedicated tests                                                      |
| 14  | **Accessibility of drag-and-drop** editor                                                                                           | Medium   | Non-gesture placement mode; accessibility elements; audit in Phase 6                                              |
| 15  | **Companion in a native overlay can't sit behind furniture**                                                                        | Medium   | Sprite companion drawn in the Skia depth pass (§2.12)                                                             |
| 16  | **"Intelligent planner" expectations**                                                                                              | Low–Med  | Deterministic and explainable; named accurately in UI                                                             |
| 17  | **Scope** — nine feature areas                                                                                                      | High     | Phased plan; each phase ships something real; non-goals below                                                     |
| 18  | **IP / licensing** — fonts, AI-assisted art ownership, original item/companion designs                                              | Medium   | OFL fonts only; record provenance for every asset; avoid look-alikes of existing characters                       |
| 19  | **Local migrations** corrupt on update                                                                                              | Medium   | Migration fixtures from each prior schema version in CI                                                           |
| 20  | Custom-code Supabase auth token storage mistakes                                                                                    | Low–Med  | Use the documented encrypted-storage pattern                                                                      |

**Non-goals for v1 (stated so nothing is implied):** real 3D; app blocking; purchasable coins; friend/partner accountability and leaderboards; LLM features; dark mode; Realtime sync; web version; localization beyond what's confirmed in §8.

---

## 8. Open decisions (I'll use my default if you don't answer)

| #   | Decision                                                                                                              | My default                                                    |
| --- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | Is `AminoA5/A5-focus` the repo, and should it be renamed `a-five-focus`? Grant push access after approval?            | Use `A5-focus` as is                                          |
| 2   | **Bundle ID / Android package** (permanent) and your Apple Developer / Google Play accounts                           | Need from you before Phase 0 device builds                    |
| 3   | **Audience & minimum age** (university vs school; under-13 changes everything)                                        | 16+ / university students                                     |
| 4   | **Art source:** commissioned illustrator, licensed packs, AI-assisted with cleanup, or hybrid; budget                 | Hybrid, with strict provenance tracking                       |
| 5   | **Companion concept** — choose a direction (e.g. cloud creature, paper-crane bird, round ice-fox) or provide your own | I'll present 3 sketches' worth of written concepts in Phase 0 |
| 6   | **"Accountability"** = self-accountability only in v1, or partners/friends?                                           | Self only; partners post-launch                               |
| 7   | Dark mode in v1?                                                                                                      | No                                                            |
| 8   | Languages/RTL in v1?                                                                                                  | English-first, i18n-ready (no hard-coded strings)             |
| 9   | Monetization (none / subscription / cosmetic IAP)                                                                     | None in v1; coins earn-only                                   |
| 10  | Planner = rule-based and explainable (vs LLM-assisted)                                                                | Rule-based                                                    |

---

## 9. What happens next

On your approval (and answers or "use defaults" on §8) I will begin **Phase 0 only**: scaffold the Expo/TypeScript project, tooling, CI, design tokens and `GlassSurface`, then run the spikes and report measured results before any product feature is built.
