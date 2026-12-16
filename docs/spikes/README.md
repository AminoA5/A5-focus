# Phase 0 test strategy

Nothing in this document has been run yet. The harnesses are built and bundle for both platforms, but the container that builds this project has no device, so **every result table below is empty and there is no Skia go/no-go until you fill them in**. How to get the builds onto your devices: [`INSTALL.md`](./INSTALL.md).

## Principles

- **iOS is the primary design target.** Decisions are judged on the iPhone first. Android is fully supported, so a result that is fine on iPhone but broken on Android is still a failure to fix, not a footnote.
- **Two physical devices, each with a clear job.** Anything not listed for a device is not tested on it.
- **Release-mode builds only for performance.** The `device-test` EAS profile makes release builds (optimised Hermes bundle). Development builds are not used at all: you have no computer to run a dev server.
- **No result is inferred.** Numbers come from the in-app Share buttons or from what you read off the device. If a test is skipped it stays blank.

## What each device is for

| Device                 | Primary job                                                                                          | Not its job                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **iPhone 16 Pro Max**  | iOS UI, Liquid Glass-inspired controls, typography, animations, room rendering, background timer     | Tablet layouts (the iOS build is iPhone-only)         |
| **Samsung Galaxy Tab** | Android UI, responsive tablet layouts, room rendering, timer reliability under Samsung battery rules | Judging iOS look and feel; judging phone-size Android |

Record the exact **Galaxy Tab model, Android version and One UI version**, and the **iOS version** (Settings → General → About) in every results table. The iOS version decides whether you see real Liquid Glass (iOS 26 or later) or the fallback.

### What these two devices cannot tell us

Be careful reading the results:

- Both are high-end or large-screen devices. The architecture's performance risk is **low-end Android** (architecture §9, risk 2). A pass on the iPhone 16 Pro Max (A18 Pro, 120 Hz ProMotion) and a Galaxy Tab says "fine on flagship and large-tablet hardware", not "fine on a 3 GB phone". The Skia decision recorded from these runs is therefore **"go for these devices, low-end unverified"**, with the Views fallback (`RoomRenderer` interface, option A) kept alive until a low-end Android is tested.
- The 120 Hz iPhone gives frame gaps of about 8 ms when healthy. The harness's 25 ms "jank" threshold still means a missed frame there, but fps will read near 120 rather than 60.
- A tablet's large screen means the Skia canvas is rendered at a larger size than on a phone, so the Tab is a fair test of fill-rate, not of phone-screen layouts.

## Reading the numbers

Targets are from architecture §2 (room renderer, "Performance targets"): 60 fps drag on a mid-range Android; scene rebuild under 5 ms for 60 items; decoded sprite memory around 40 MB or less. The harness also flags any frame gap over 25 ms as jank. The following acceptance line is **proposed here, not from the architecture**; change it before reading results if you disagree: UI thread averaging at least 55 fps (on the 120 Hz iPhone, at least 100 fps), jank under 5%, worst frame under 50 ms, at 40 items.

## Tests by area

### 1. Room rendering (both devices)

Route: **Me tab → Test tools → Room renderer spike**. Placeholder boxes and a placeholder companion with real domain code (grid, collision, depth sort, BFS walking).

1. Fully charged, not in battery-saver / Low Power Mode, brightness fixed, screen timeout long.
2. Open the spike with the default **40 items** and the companion **on**. Tap **Reset stats**, then drag furniture continuously for **30 seconds**, including across crowded areas, while the companion walks. Tap **Share results** and paste the text into the table.
3. Tap **Stress: 80 items** and repeat step 2.
4. **Sustained run:** repeat step 2 for **5 minutes** at 40 items. Note whether fps drops over time (thermal throttling) and how warm the device gets.
5. Memory: the harness cannot read it. Skip unless you have a profiler; it stays blank, not guessed.

| Device | OS / build | Items | UI fps | UI jank % | UI worst ms | JS fps | Sort ms | Sprite gen ms | 5-min trend | Verdict |
| ------ | ---------- | ----- | ------ | --------- | ----------- | ------ | ------- | ------------- | ----------- | ------- |
|        |            | 40    |        |           |             |        |         |               |             |         |
|        |            | 80    |        |           |             |        |         |               |             |         |

Already verified without a device: depth-sort correctness (20,000 sparse and 9,000 dense random layouts, up to 112 items, no cycles or order errors), collision and walking paths. See ADR 0004.

### 2. Background timer and notifications

Route: **Test tools → Timer & notification spike**. Real timer reducer plus a scheduled local notification. **What it can measure:** timer correctness after backgrounding (the log prints `timer phase end − scheduled instant`, expected 0 ms), delivery time when the notification arrives in the foreground, and delivery time when you tap it from the tray (`notification.date`). **What it cannot:** whether the banner appeared on time while the app was suspended. Note the wall-clock time you see the banner, or time it against a second clock, and write the difference in Notes.

Run each scenario once per device with the 1-minute length unless stated. After each run open the app (or tap the notification) and **Share log**.

| #   | Scenario                                                                  | iPhone | Tab |
| --- | ------------------------------------------------------------------------- | :----: | :-: |
| 1   | Stay in the app until the phase ends                                      |   ✓    |  ✓  |
| 2   | Switch to another app for the whole minute                                |   ✓    |  ✓  |
| 3   | Lock the screen for the whole minute                                      |   ✓    |  ✓  |
| 4   | Pause for 20 s, resume; the notification must move to the new end         |   ✓    |  ✓  |
| 5   | Force-quit the app after starting; wait for the end                       |   ✓    |  ✓  |
| 6   | 25-minute length, locked, unplugged, untouched (so the OS can idle)       |   ✓    |  ✓  |
| 7   | Optional: 60-minute idle on the Tab, to reach deeper Doze                 |        |  ✓  |
| 8   | iPhone: Low Power Mode on; Focus / Do Not Disturb on (banner suppressed?) |   ✓    |     |
| 9   | iPhone: ringer switch silent vs. sound                                    |   ✓    |     |
| 10  | Tab: **Delivery: alarmClock** versus bestEffort, scenarios 3 and 6        |        |  ✓  |
| 11  | Tab: app set to Samsung "Sleeping apps" / "Deep sleeping apps"            |        |  ✓  |
| 12  | Tab: battery setting Restricted vs Optimized vs Unrestricted              |        |  ✓  |
| 13  | Tab: with "Alarms & reminders" permission on vs. off                      |        |  ✓  |

| Device | OS  | Scenario # | Delivered late by (s) | Timer vs schedule (ms) | Banner appeared? | Notes |
| ------ | --- | ---------- | --------------------- | ---------------------- | ---------------- | ----- |
|        |     |            |                       |                        |                  |       |

### 3. iPhone 16 Pro Max only

- **Liquid Glass-inspired controls** (Design gallery → "Glass modes"): note the iOS version. On iOS 26+ the `native` tile should be real Liquid Glass and the default mode should resolve to `native`. Check legibility of text over the busiest part of the backdrop. Then turn on **Settings → Accessibility → Display & Text Size → Reduce Transparency**: the default must switch to opaque. Repeat with **Increase Contrast**.
- **Typography** (gallery → "Font candidates"): do the four timer samples per family stay the same width? Compare Figtree, Plus Jakarta Sans and Nunito against the system font at arm's length. Then **Settings → Display & Brightness → Text Size** at the largest setting: note that the app currently uses fixed sizes, so it will not scale (a known gap, recorded rather than hidden).
- **Animations:** press the buttons repeatedly (spring scale), switch tabs, drag in the room. Then turn on **Reduce Motion**: button press scale should be disabled.

| iOS version | native glass looks right? | Reduce Transparency → opaque? | Increase Contrast ok? | Digits steady (Figtree / Jakarta / Nunito / system) | Preferred font | Animation notes |
| ----------- | ------------------------- | ----------------------------- | --------------------- | --------------------------------------------------- | -------------- | --------------- |
|             |                           |                               |                       |                                                     |                |                 |

### 4. Galaxy Tab only

- **Android UI:** gesture navigation vs 3-button navigation (content hidden behind the system bars?), status-bar icons legible on the light background, keyboard behaviour, the back gesture, glass modes fall back to tint (by design on Android, ADR 0003).
- **Responsive tablet layouts:** the app has **not** been designed for large screens yet. Expect the first run to show phone layouts stretched across the tablet, and treat that as the finding, not a failure of the test. Check portrait and landscape (rotate; newer Android versions may ignore the app's portrait lock on large screens), split-screen with another app, and the font/display-size settings. Take screenshots of anything that looks wrong.
- **Fonts on Android:** whether `tabular-nums` keeps the timer digits steady.

| Tab model | Android / One UI | Portrait ok? | Landscape ok? | Split-screen ok? | Bars / insets ok? | Digits steady (4 fonts) | Notes |
| --------- | ---------------- | ------------ | ------------- | ---------------- | ----------------- | ----------------------- | ----- |
|           |                  |              |               |                  |                   |                         |       |

### 5. Native tabs vs the custom floating bar (spike e)

Not built yet. It follows once the glass result on iOS 26 is known. Compare the custom bar in `src/app/(tabs)/_layout.tsx` against `expo-router/native-tabs` on Liquid Glass fidelity, VoiceOver and Dynamic Type, and whether five tabs with a prominent Focus tab is possible without custom drawing.

## Permissions and Apple / Google configuration, per test

"Setup" means something you do once outside the app. Nothing here needs a Mac.

| Test                                                   | iPhone 16 Pro Max                                                                                                                                                                                                                                                              | Galaxy Tab                                                                                                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Installing the build at all**                        | **Paid Apple Developer Program membership**; your iPhone's UDID registered (done from the phone, in Safari); ad hoc provisioning profile created by EAS; **Developer Mode** switched on (iOS 16+)                                                                              | Allow "install unknown apps" for the browser; on Samsung, **Auto Blocker** may need switching off; no developer account needed                              |
| **Room rendering**                                     | Nothing extra                                                                                                                                                                                                                                                                  | Nothing extra                                                                                                                                               |
| **Glass / typography / animation checks**              | Nothing extra (accessibility settings are in Settings)                                                                                                                                                                                                                         | Nothing extra                                                                                                                                               |
| **Timer: notification appears**                        | Allow notifications at the first-run prompt. The build's notification plugin adds the Push Notifications entitlement (`aps-environment`), which EAS enables on the App ID when you sign in to Apple. **No APNs key is needed**: these are local notifications, not remote push | Allow notifications at the prompt (Android 13+ runtime permission `POST_NOTIFICATIONS`)                                                                     |
| **Timer: exact delivery (`alarmClock`)**               | Not applicable                                                                                                                                                                                                                                                                 | **Settings → Apps → Special access → Alarms & reminders → allow.** Declared via `SCHEDULE_EXACT_ALARM`; without the grant it silently behaves as bestEffort |
| **Timer: surviving OS and Samsung battery management** | Low Power Mode and Focus are Settings toggles. A force-quit app still receives its scheduled local notification (this is what scenario 5 tests)                                                                                                                                | Settings → Battery → Background usage limits (Sleeping / Deep sleeping apps); per-app battery mode. All in the Settings app                                 |
| **Time Sensitive notifications (break through Focus)** | **Not tested.** Needs the Time Sensitive Notifications capability on the App ID plus an app change. Deferred to the notifications phase                                                                                                                                        | Not applicable                                                                                                                                              |
| **Not part of Phase 0**                                | Live Activities / Dynamic Island, remote push (APNs key), TestFlight, App Store Connect record, Family Controls (app blocking needs an entitlement Apple must approve)                                                                                                         | Google Play account, Play Console, exact-alarm Play policy declaration                                                                                      |

Two things to decide later from these results, not now: whether production declares `SCHEDULE_EXACT_ALARM` (Google Play restricts exact-alarm permissions) and whether the app needs the Time Sensitive capability on iOS.

## Cleanup after Phase 0

Remove the losing font packages, the spike routes, the spike flag (`src/shared/spikes.ts`), the Me-tab test entry and the `SCHEDULE_EXACT_ALARM` permission unless the results justify keeping it. The three font packages and the spike code ship in every test build until then.
