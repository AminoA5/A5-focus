# ADR 0003 — GlassSurface strategy and Android blur

**Status:** Accepted (Android blur to be revisited in a spike) · **Date:** 2026-12-16 · **Amends:** architecture §2.15, §6.4

## Context

The architecture assumed Android could not blur cheaply and chose a tinted fallback. SDK 58 docs state `expo-blur` is **stable on Android** (since SDK 55) but requires wrapping the blurred content in a `BlurTargetView` and passing its ref to `BlurView`; it uses the efficient RenderNode API on Android 12+ and a slow RenderScript path on older versions (`dimezisBlurViewSdk31Plus` avoids the slow path). `GlassView` (`expo-glass-effect`) is iOS-only and falls back to a plain `View` below iOS 26.

## Decision

`GlassSurface` renders one of four modes chosen by the pure function `resolveGlassMode`:

| Mode     | When                                                                |
| -------- | ------------------------------------------------------------------- |
| `native` | iOS with `isLiquidGlassAvailable()` (iOS 26+)                       |
| `blur`   | iOS < 26                                                            |
| `tint`   | Android and other platforms — near-opaque white + hairline + shadow |
| `opaque` | iOS Reduce Transparency enabled                                     |

Android keeps the `tint` mode for now because real blur needs a `BlurTargetView` wrapping the screen content, which couples every screen to the glass system, and the room canvas animates continuously beneath floating chrome. Adding Android blur is a deliberate follow-up: prototype a `BlurTargetView` at the tab-layout level and measure on a mid-range device.

## Consequences

- The architecture's "no live blur on Android" constraint is relaxed to "not yet, by choice".
- Reduce Transparency is honoured on iOS only (`AccessibilityInfo`); Android has no equivalent setting.
- Not verified on device: native iOS 26 glass, iOS < 26 blur look, Android tint look. Only the web rendering of `blur`/`tint`/`opaque` has been inspected.
