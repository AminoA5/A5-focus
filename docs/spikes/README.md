# Phase 0 spike protocols

These spikes need a **real phone**. The harnesses are built and bundle for iOS and Android, but nothing here has been run on a device, so **no result below is filled in and there is no Skia go/no-go yet**. Run the protocols, paste the shared output into the results tables, and record the decision in `docs/adr/0004-phase-0-status.md`.

All harness routes are dev-only. They are reachable from **Design gallery → Phase 0 spikes** in a development build, and from a release build only when it was built with `EXPO_PUBLIC_ENABLE_SPIKES=1`.

> Always measure a **release** build for performance. Development builds run the JS bundle unoptimised and report pessimistic numbers. Build one with `eas build --profile preview` (once the bundle ID is chosen) or locally with `npx expo run:android --variant release` / `npx expo run:ios --configuration Release`.

## Reference devices

Pick the weakest hardware you have, since that is what decides the go/no-go.

- One **low/mid Android** (for example a 3–4 GB RAM device from 2–4 years ago).
- One **older iPhone** (iPhone 11 or similar, or the oldest you can run iOS 17 on).
- Optionally a current iPhone on iOS 26 for the glass comparison.

## (a) Isometric room renderer — Skia

Route: `/dev/room-spike`. Placeholder boxes and a placeholder companion, real domain code (grid, collision, depth sort, BFS walking).

**Protocol**

1. Release build, device charged and not in battery-saver mode.
2. Open the spike with the default **40 items** and the companion **on**.
3. Tap **Reset stats**, then drag furniture around continuously for **30 seconds**, including across crowded areas. Let the companion walk while you drag.
4. Tap **Share results** and paste the text below.
5. Tap **Stress: 80 items**, repeat steps 3–4.
6. Repeat on the second device.

**Targets (architecture §2, room renderer section, "Performance targets"; still unmeasured):** 60 fps drag on a mid-range Android; scene rebuild under 5 ms for 60 items (the harness reports the depth-sort part of that as "Sort ms"); decoded sprite memory around 40 MB or less. The harness also flags a frame gap over 25 ms as "jank". That threshold and the working acceptance line below are **proposed here, not from the architecture**: UI thread averaging 55 fps or better, jank under 5%, worst frame under 50 ms at 40 items. Adjust them if you disagree before reading the results. If 40 items miss on the low-end Android but 20–25 items pass, the answer is "fall back to option A (Views) behind `RoomRenderer`", not "Skia is unusable". Record memory from Xcode Instruments or Android Studio Profiler; the harness cannot read it.

What is already verified without a device: depth-sort correctness (20,000 sparse and 9,000 dense random layouts, up to 112 items and about 8.8 M "behind" pairs, produced no cycles and no order violations), collision, and walking paths. See ADR 0004.

| Device | OS  | Build | Items | UI fps | UI jank % | UI worst ms | JS fps | Sort ms | Sprite gen ms | Memory | Verdict |
| ------ | --- | ----- | ----- | ------ | --------- | ----------- | ------ | ------- | ------------- | ------ | ------- |
|        |     |       | 40    |        |           |             |        |         |               |        |         |
|        |     |       | 80    |        |           |             |        |         |               |        |         |

## (c) Background timer and notification accuracy

Route: `/dev/timer-spike`. Uses the real timer reducer and a scheduled local notification (expo-notifications DATE trigger).

**What it can measure:** timer correctness after backgrounding (the log prints `timer phase end − scheduled instant`, expected 0 ms), delivery time of the notification when it is received in the foreground, and delivery time when tapped from the tray (`notification.date`). **What it cannot:** whether the banner appeared on time while the app was suspended. Read the time stamp on the banner in the tray, or time it with a second device.

**Protocol (repeat per device; use the 1-minute length unless noted)**

1. Allow notifications when asked. Tap **Start**.
2. Scenarios, one run each:
   1. Stay in the app until it finishes.
   2. Switch to another app for the whole minute.
   3. Lock the screen for the whole minute.
   4. Lock the screen, leave the phone **unplugged and untouched for 25 minutes** (use the 25-minute length) so the device can enter Doze or deep sleep.
   5. Start, then force-quit the app. Wait for the end.
   6. Start, pause for 20 s, resume; confirm the notification moved.
   7. **Android only:** repeat 3 and 4 with **Delivery: alarmClock**, and with bestEffort on a phone with an aggressive battery manager.
3. After each run open the app (or tap the notification) and **Share log**.

| Device | OS  | Scenario | Delivered late by (s) | Timer vs schedule (ms) | Notification appeared? | Notes |
| ------ | --- | -------- | --------------------- | ---------------------- | ---------------------- | ----- |
|        |     |          |                       |                        |                        |       |

Note: `alarmClock` delivery needs `SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM` on Android 12+. `SCHEDULE_EXACT_ALARM` is declared in `app.json` for this spike only. Google Play restricts exact-alarm permissions, so whether production ships with it is a decision to make from these results, not a given.

## (b) Glass fallbacks

Route: `/dev/gallery` → "Glass modes over an illustrated backdrop". Compare `native` / `blur` / `tint` / `opaque` on iOS 26, iOS 17/18 and Android. Check legibility of text over the busiest part of a room image, and that turning on **Reduce Transparency** (iOS Settings → Accessibility → Display) switches to opaque.

| Device | OS  | native looks right? | blur looks right? | tint legible? | Reduce Transparency respected? | Notes |
| ------ | --- | ------------------- | ----------------- | ------------- | ------------------------------ | ----- |
|        |     |                     |                   |               |                                |       |

## (d) Fonts

Route: `/dev/gallery` → "Font candidates". The four timer samples per family must be the same width when `tabular-nums` is applied; look for jitter by eye, then screenshot.

Static analysis (fontTools, SemiBold weight; no device needed): Figtree and Plus Jakarta Sans have proportional digits (advance widths vary) and a `tnum` feature, so `tabular-nums` has to work for them. Nunito's digits are all the same width by default and it has no `tnum` feature. Whether React Native applies `fontVariant: ['tabular-nums']` to these downloaded static fonts is **unverified** until run on iOS and Android.

| Device | OS  | Figtree digits steady? | Plus Jakarta digits steady? | Nunito digits steady? | Preferred | Notes |
| ------ | --- | ---------------------- | --------------------------- | --------------------- | --------- | ----- |
|        |     |                        |                             |                       |           |       |

The three font packages and the spike routes are bundled into every build for now. Remove the losing font packages and the spike code once the decisions are recorded.

## (e) Native tabs vs the custom floating bar

Not built yet. Needs iOS 26 to judge, so it follows (b). Compare the custom bar in `src/app/(tabs)/_layout.tsx` against `expo-router/native-tabs` on: Liquid Glass fidelity, accessibility (VoiceOver, Dynamic Type), and whether the five-tab layout with a prominent Focus tab is possible without custom drawing.
