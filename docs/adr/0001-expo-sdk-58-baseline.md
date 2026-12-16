# ADR 0001 — Expo SDK 58 baseline

**Status:** Accepted · **Date:** 2026-12-16

## Context

The architecture was approved on a stack of "current stable Expo SDK" without pinned versions. At project creation the current SDK was **58** (`expo ~58.1.3`).

## Decision

Start from the official `create-expo-app` default template (SDK 58) and pin to the SDK-compatible set it resolves:

| Package                            | Version           |
| ---------------------------------- | ----------------- |
| expo                               | ~58.1.3           |
| react / react-native               | 19.3.0 / 0.88.2   |
| expo-router                        | ~58.1.0           |
| react-native-reanimated / worklets | 4.7.1 / 0.13.0    |
| react-native-gesture-handler       | ~3.3.0            |
| expo-glass-effect / expo-blur      | ~58.0.6 / ~58.0.6 |
| typescript                         | ~6.0.3            |
| jest / jest-expo                   | ^30 / ~58.0.16    |

New dependencies are added with versions from `node_modules/expo/bundledNativeModules.json` (the SDK's recommended set). `npx expo install` could not be used in the sandbox that scaffolded this (it needs `api.expo.dev`), so versions were read from that file and installed with npm. Re-run `npx expo install --check` on a networked machine.

## Consequences

- TypeScript 6 no longer auto-includes `@types/*`; `tsconfig.json` lists `"types": ["jest", "node"]`.
- React Compiler is enabled (template default). Reanimated shared values must use `.get()` / `.set()` rather than `.value =` inside components, or the `react-hooks/immutability` lint rule fails.
- `@testing-library/react-native` v14: `render` and `fireEvent` are async — tests must `await` them.
- Jest needs `resolver: 'react-native-reanimated/jest/resolver'` for Reanimated 4.
- `Tabs` is imported from `expo-router/js-tabs`; the `expo-router` export is deprecated, and `BottomTabBarProps` now exposes `emitter` / `navigateToTab` (not React Navigation's `navigation`).
