# ADR 0004 — Phase 0 status and spike results

**Status:** Open (harnesses built; waiting on device results) · **Date:** 2026-12-16

Phase 0 exit criteria (architecture §3): ADRs for each spike with **measured numbers**, and a go/no-go on Skia.
The environment that built this baseline is a Linux container with no iOS simulator, Android emulator or physical device, so spikes that need hardware are **not done**, and no performance figures exist yet. For each spike the work that _can_ be done here is done and tested; the harness that produces the device numbers is built; the numbers themselves are not.

| Item                                                                            | Status                                                        | Notes                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project scaffold, strict TS, lint, format, CI                                   | **Done**                                                      | `npm run check` passes: typecheck, lint, 74 tests in 10 suites                                                                                                                                                                        |
| Architecture boundary lint                                                      | **Done**                                                      | Probe violations (core→design-system, design-system→route) are rejected. Cross-feature entry-point rule deferred until two features exist                                                                                             |
| Design tokens + contrast verification                                           | **Done**                                                      | Palette pairings asserted against WCAG AA in tests                                                                                                                                                                                    |
| `GlassSurface`, Button, Card, AppText, Screen, FloatingTabBar                   | **Done (web-inspected only)**                                 | Both native bundles (iOS/Android Hermes) compile via `expo export`; not run on a device                                                                                                                                               |
| Spike (a) domain: grid/iso maths, placement validation, depth sort, pathfinding | **Done, tested**                                              | Pure `features/home/domain`, no React or native imports. See "Depth-sort evidence" below                                                                                                                                              |
| Spike (a) renderer: Skia room, drag, depth-sorted companion                     | **Harness built, not run**                                    | `/dev/room-spike`. Compiles into both native bundles; never executed on a device or simulator. **No Skia go/no-go and no frame-rate, memory or sprite-generation numbers exist.** Protocol and results table: `docs/spikes/README.md` |
| Timer domain (pure reducer)                                                     | **Done, tested**                                              | `features/focus/domain/timer.ts`: timestamp-based, deterministic, example tests for suspension and backwards clock jumps, plus property tests that elapsed/remaining/banked time stay in bounds under arbitrary event sequences       |
| Spike (b): glass fallbacks on iOS 26 / iOS 17 / Android                         | **Pending device**                                            | `/dev/gallery` (dev builds only) shows all four modes side by side                                                                                                                                                                    |
| Spike (c): background timer accuracy                                            | **Harness built, not run**                                    | `/dev/timer-spike`: real reducer + scheduled DATE notification, logs drift and shares the log. Needs locked-screen / Doze / force-quit runs on hardware                                                                               |
| Spike (d): font specimen (Figtree / Plus Jakarta Sans / Nunito)                 | **Specimen built; static analysis done; device look pending** | See "Font findings". System font stays the default until a family is picked                                                                                                                                                           |
| Spike (e): native tabs vs custom bar                                            | **Partly**                                                    | Custom floating bar built on `expo-router/js-tabs`. The SDK 58 template itself uses `expo-router/native-tabs` (no longer marked unstable), so the comparison is worth finishing on iOS 26                                             |
| EAS / store identifiers                                                         | **Blocked on owner**                                          | Bundle ID / package, Apple and Google accounts, `eas init` (needs an Expo login)                                                                                                                                                      |

## Decisions made while building the spikes

1. **Spike room is 12×12, not 10×10.** The approved plan said a 10×10 room with ~40 pieces. A property test showed a 10×10 room at 50% fill only fits about 21–31 randomly placed pieces, so it could not exercise the target load. The room is 12×12, fill is capped at 55%, and generated layouts must keep all free floor connected (random placement sealed off pockets, leaving the companion unable to reach 84% of the floor in the first version). This is a spike parameter, not a product room size.
2. **Skia 2.14.0 is pinned exactly** (the SDK-recommended version). Skia 2.x paths are immutable (`Skia.PathBuilder.Make()…build()`).
3. **Gesture handling uses Gesture Handler v3 hooks** (`usePanGesture` / `GestureDetector`), with the drag tile calculation on the UI thread and only begin/hover/end crossing to JS via `scheduleOnRN`. The root layout now wraps the app in `GestureHandlerRootView`, which v3 requires.
4. **Sprites are generated at runtime** into offscreen Skia surfaces at 2× for the spike. This is placeholder art, labelled as such. It is not the production pipeline (pre-rendered atlas files, architecture §2) and says nothing about real art cost.
5. **Timer harness uses `expo-notifications` DATE triggers.** For Android, an `alarmClock` delivery mode is available but needs the exact-alarm permission on Android 12+. `SCHEDULE_EXACT_ALARM` is declared in `app.json` **for the spike only**. Google Play restricts that permission, so whether production declares it is to be decided from the results.
6. **The spike routes and three font packages ship in every build** for now. They are dev-gated (`__DEV__` or `EXPO_PUBLIC_ENABLE_SPIKES`) but still bundled. Remove the losing font packages and the harnesses once the decisions below are recorded.
7. React Compiler is on, which forced two patterns in spike code: shared values use `.get()/.set()`, and long-lived callbacks read state through `useLatest` (`src/shared/useLatest.ts`) instead of render-time ref writes.

## Depth-sort evidence (no device needed)

`features/home/domain/depthSort.ts` orders pieces with a topological sort over a "behind" relation on grid rectangles (a is behind b when a ends before b starts on x and sits above b on y, or the same with the axes swapped). Besides the unit and property tests in the repo, temporary stress runs (not kept, to keep the suite fast) generated:

- 20,000 sparse layouts in 16- and 20-wide rooms, and
- 9,000 dense layouts (maximum piece size 2, 4 and 8; up to 112 items; about 8.8 million "behind" pairs in total),

and found **0 cycles (the fallback path never triggered) and 0 order violations**. This supports the claim that axis-aligned rectangle footprints do not produce depth cycles in this model. It does not cover pieces with non-rectangular footprints, wall-mounted items or stacking (shelf items), which are out of scope until the home phase.

## Font findings (static analysis only)

Measured with fontTools on the SemiBold files of each package:

| Family            | Digit advance widths                      | `tnum` feature |
| ----------------- | ----------------------------------------- | -------------- |
| Figtree           | Proportional (419–645 units)              | Present        |
| Plus Jakarta Sans | Proportional (392–716 units)              | Present        |
| Nunito            | All digits 600 units (tabular by default) | Absent         |

So all three can in principle give steady timer digits, via `tnum` for the first two and by default for Nunito. **Not verified:** that React Native's `fontVariant: ['tabular-nums']` actually takes effect for these downloaded static fonts on iOS and on Android. That, and which family looks right, needs the specimen run on a device. No family is chosen.

## What the user needs to do next

1. Join the Apple Developer Program (the iPhone cannot install any test build without it), then follow `docs/spikes/INSTALL.md` to build and install on the iPhone 16 Pro Max and the Galaxy Tab (decisions in ADR 0005). Do Android first; it has no Apple dependency.
2. Run the tests in `docs/spikes/README.md` on each device and paste the shared output back.
3. Choose the real bundle identifier and package name before any store build (the `.test` identifier is for test builds only).
4. Based on the numbers, decide: Skia go / fall back to Views (for these devices; low-end Android remains untested); a font family; custom bar vs native tabs; whether to ship the exact-alarm permission.
