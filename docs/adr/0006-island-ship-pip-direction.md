# ADR 0006: Island, ship and Pip direction (iPhone first)

Status: accepted (owner approved the direction after reviewing the design boards)

## Context

The Android room spike (Skia) crashed on the owner's tablet, and the owner moved to an
iPhone-first product with a Dynamic Island timer. The owner chose a cozy, hand-painted
look (mood and layout inspired by Odd Catch and Focus Friend; none of their art, names or
characters are used) and a game loop: focus to earn coins, spend coins to restore a ship,
grow a study buddy ("Pip"), and plan around exams.

## Decisions

- **Art is raster.** The approved illustrations are rendered to PNG (2x) and shown with
  `expo-image`. SVG filters used for the painted look are not available in native SVG renderers,
  and Skia is no longer on the critical path. Source generators are not in the repo yet.
- **World state is small and local.** `zustand` + `expo-sqlite`'s localStorage shim
  (`src/platform/storage.ts`). This is a deliberate shortcut from architecture.md (Drizzle
  tables, `active_session` rows). Session history, soft delete and sync still move to Drizzle later.
- **Rewards are paid once per completed focus phase** (`world/store.grantFocus`, keyed by
  session start + cycle). Stopping early pays nothing.
- **Exam logic is rules-based** (`features/exams/domain`): days left, difficulty, study still
  needed, days since last study. It is not an LLM and says so in the UI.
- **Escalation ladder** (14/7/3/1/0 days) is computed and displayed. Reminders and app
  locking are not implemented yet.

## Not built (needs a native iPhone build and Apple Developer membership)

- Dynamic Island / Live Activity (`expo-widgets`, needs `ios.bundleIdentifier`).
- Locking other apps: iOS only allows this for apps the user picks via Screen Time
  (FamilyControls / ManagedSettings) and needs an Apple entitlement approval that may be refused.
  iOS cannot lock the whole phone.
- Local notifications for exam reminders.
- House rooms and garden purchases.

## Verification

The slice runs on web (`npx expo start --web`) for review without a Mac. That is a preview of the
same code, not an iOS simulator. Nothing here has been run on an iPhone yet.

## Playable web preview

`npx expo export -p web --output-dir dist-web && python3 scripts/build-web-preview.py` produces one
HTML file (`dist-web-single/index.html`) with the JS and art inlined. It was tested in a normal tab and
inside sandboxed iframes. In a sandboxed frame without storage, progress lives in memory only and is
lost on reload. It is a review aid, not the product: the product is the iOS app.
