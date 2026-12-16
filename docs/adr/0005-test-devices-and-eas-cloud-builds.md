# ADR 0005 — Test devices and EAS cloud builds

**Status:** Accepted · **Date:** 2026-12-16

## Context

The owner has two physical test devices, an **iPhone 16 Pro Max** and a **Samsung Galaxy Tab**, and **no Mac or personal computer**. Phase 0 spikes need release-mode builds on real hardware. iOS is the primary design target; Android must remain fully supported.

## Decisions

1. **Primary test devices.** The iPhone covers iOS UI, Liquid Glass-inspired controls, typography, animations, room rendering and background timer behaviour. The Galaxy Tab covers Android UI, responsive tablet layouts, room rendering and timer reliability. Details and result tables: `docs/spikes/README.md`.
2. **EAS cloud builds, internal distribution, release mode.** One profile, `device-test`, in `eas.json`: `distribution: internal`, Android as an APK, iOS ad hoc provisioning. No development-client profile: without a computer there is nowhere to run a dev server, and `expo-dev-client` is not installed. The template's `development` and `preview` profiles were removed because they would fail (no identifiers) or be unusable here. `production` is unchanged.
3. **Test identity is separate from production identity.** `app.config.ts` (extending `app.json`) gives builds with `APP_VARIANT=test` the name "A Five Focus (Test)" and the identifier `io.github.aminoa5.afivefocus.test` on both platforms. Normal config still has **no** bundle identifier or package, so a production build cannot be made until the owner chooses one. The `.test` identifier is a throwaway test identity derived from the public repository owner, not a store decision. Changing it after the first iOS build means registering a new App ID.
4. **Spike screens are reachable in test builds.** `src/shared/spikes.ts` exposes `SPIKES_ENABLED` (`__DEV__` or `EXPO_PUBLIC_ENABLE_SPIKES=1`, which the `device-test` profile sets). The gallery and spike routes check it, and the Me tab shows a "Test tools" button only when it is on. This fixes a gap in the previous commit: the gallery was gated on `__DEV__` alone and nothing linked to it, so a release build could not have reached it.
5. **A cloud terminal is the one place a command line is needed.** `eas init`, `eas device:create` and the first iOS/Android builds are interactive (Apple sign-in with 2FA; Android keystore generation). The owner runs them in a GitHub Codespace from the tablet (`docs/spikes/INSTALL.md`). Apple credentials are typed only into the owner's own terminal. They are never sent to the assistant, and the assistant's environment is not used for them.
6. **Tag-triggered workflows are optional and untested.** `.eas/workflows/device-test-{android,ios}.yml` start builds on `test-*` tags. They depend on GitHub being linked to the Expo project and on the credentials above, and GitHub's default branch here is `claude/phase-0-foundations`, so whether the workflow file is read from the tagged commit is unconfirmed.

## What needs Apple or Google configuration

- **iPhone:** paid Apple Developer Program membership; the device's UDID registered with Expo/Apple (from the iPhone, via Safari); an ad hoc provisioning profile and distribution certificate (EAS creates both); iOS Developer Mode on the phone. The `expo-notifications` plugin adds the `aps-environment` entitlement, so the App ID gets the Push Notifications capability. No APNs key is needed for local notifications. Not needed in Phase 0: TestFlight, an App Store Connect app record, Time Sensitive Notifications, Live Activities, Family Controls.
- **Android:** nothing from Google. APK sideload only. `SCHEDULE_EXACT_ALARM` is declared for the exact-alarm comparison (spike only; Google Play restricts it), and on Android 12+ the user must also grant "Alarms & reminders" for it to take effect.

## Consequences

- iOS builds need the owner's Apple membership. No part of the iPhone testing can happen before it is active, and a new device can take 24–72 hours to become installable.
- Two flagship-class devices do not cover low-end Android, which is the architecture's main performance risk. Any Skia decision from these runs is scoped to these devices (see `docs/spikes/README.md`).
- The Galaxy Tab will show phone layouts stretched on a large screen; tablet-responsive layout is not built and is recorded as an expected finding.
- The iOS build is iPhone-only (`supportsTablet: false`).
- Free-plan EAS builds are low priority and quota-limited; waiting in a queue is normal.
