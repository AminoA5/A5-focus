# Installing the test builds (no Mac, no computer)

You need only your **iPhone 16 Pro Max** and your **Samsung Galaxy Tab**. The apps are built in Expo's cloud (EAS Build). The few steps that need a command line run in a browser-based cloud terminal (GitHub Codespaces) that you open on the Galaxy Tab.

Nothing here has been run end to end by me: I could not run EAS from my environment, so treat the first attempt as a trial and tell me exactly where it stops (paste the error text). Facts below come from Expo's current docs (internal distribution, app credentials, Developer Mode) and Apple's rules as Expo documents them.

## What it costs and what you need

| Item                                   | Needed for      | Cost / note                                                                                                                                                                                                                      |
| -------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Expo account                           | Both builds     | Free. The free plan has a limited monthly quota of **low-priority** builds, so a build can wait in a queue. Check `expo.dev/settings/billing`                                                                                    |
| GitHub account (you have one)          | Cloud terminal  | Codespaces has a monthly free allowance; check `github.com/settings/billing`. Stop the codespace when you finish                                                                                                                 |
| **Apple Developer Program membership** | **iPhone only** | Paid, yearly. Apple requires it to install any custom app on an iPhone. A brand-new membership can take a day or two to activate, and a newly registered device can take 24–72 hours before Apple lets it be included in a build |
| Google account / Play Console          | Nothing         | Not needed. Android test builds are installed directly as an APK                                                                                                                                                                 |

The iPhone path has the long wait. **Do the Android build first** while the Apple membership activates.

## The test app

Test builds are named **A Five Focus (Test)** and use the identifier `io.github.aminoa5.afivefocus.test` on both platforms. It is a temporary test identity: it decides nothing about the real store identifier, which stays unset until you choose it. If you would rather use another test identifier, tell me and I will change it before the first build (changing it after the first iPhone build means registering a new App ID).

Opening the app: **Me tab → "Test tools (Phase 0 spikes)"**.

## Part 1: Open a cloud terminal on the Galaxy Tab

1. On the Tab, open Chrome and go to `https://github.com/AminoA5/a5-focus`. Sign in if asked.
2. Open the branch menu and choose **`claude/phase-0-spikes`**.
3. Tap **Code → Codespaces → Create codespace on claude/phase-0-spikes**. Wait for the editor to load in the browser. If the page looks cramped, use Chrome's menu → **Desktop site**.
4. In the editor's menu (the ≡ icon, top left) choose **Terminal → New Terminal**. A command line opens at the bottom. A Bluetooth keyboard makes this much easier, but the on-screen keyboard works.
5. Install the project and the EAS tool (a few minutes):

```bash
npm ci
```

```bash
npm install -g eas-cli
```

6. Sign in to Expo. You type your own Expo username/password (and 2FA code, if you have it on) into your own terminal; nobody else sees them:

```bash
eas login
```

7. Create the Expo project (it asks to create `@your-name/a-five-focus`; answer yes):

```bash
eas init
```

If it says it cannot update the app config automatically, it prints a **project ID**. Add it to `app.json` under `"expo"` as `"extra": { "eas": { "projectId": "PASTE-ID" }, "owner": "your-expo-username" }`, or send me the ID and I will add it.

8. Save the change so it is not lost:

```bash
git add -A && git commit -m "Link Expo project" && git push
```

## Part 2: Android (Galaxy Tab). Start here.

1. In the terminal:

```bash
eas build --platform android --profile device-test
```

2. When it asks **"Generate a new Android Keystore?"** answer **Y**. Expo stores the signing key for you.
3. The build runs in the cloud. Open the link it prints (or `expo.dev` → your project → **Builds**). Wait for **Finished**. With the free plan this can take a while.
4. On the Tab, open that build page in Chrome and tap **Install** (or download the `.apk`).
5. When Android asks, allow Chrome to **install unknown apps** (Settings → Apps → Chrome → Install unknown apps). On a Samsung, if the install is blocked, open **Settings → Security and privacy → Auto Blocker** (the menu name and location vary by One UI version; this is from general knowledge, not Expo's docs) and switch it off while you install, then back on afterwards. If Google Play Protect asks to scan the app, choose to install it anyway.
6. Open **A Five Focus (Test)**. Allow notifications when asked.
7. For the exact-alarm test: **Settings → Apps → Special access → Alarms & reminders** (the path varies slightly by One UI version) and allow it for the app. Run the timer tests once without it and once with it.

## Part 3: iPhone 16 Pro Max

### 3a. Apple Developer Program

1. Enrol at `developer.apple.com/programs/enroll` (Safari on the iPhone works, or the **Apple Developer** app). Use the Apple Account you want to own the app. Wait until it shows the membership as active.

### 3b. Register the iPhone (done from the iPhone itself)

1. In the Codespace terminal:

```bash
eas device:create
```

2. Choose the **Website** option. It prints a URL and a QR code. It will ask you to sign in to your Apple account (Apple ID, password, 2FA code, typed into the terminal prompts) and pick your team.
3. Open the URL on the **iPhone** in Safari. (Use the iPhone camera on the QR code shown on the Tab, or send yourself the link.) Tap **Allow** to download the configuration profile, then **Settings → Profile Downloaded → Install**. Safari then confirms the device was registered.

### 3c. Build

1. Optional but recommended, so credential problems show up before a long build:

```bash
eas credentials:configure-build -p ios -e device-test
```

2. Start the build:

```bash
eas build --platform ios --profile device-test
```

3. Follow the prompts. Sign in to Apple when asked. EAS will create the signing certificate and the ad hoc provisioning profile, register `io.github.aminoa5.afivefocus.test`, and turn on the Push Notifications capability for it (the notification library requires that entitlement; no push key is needed). When it asks which devices to include, **select your iPhone**.
4. If the build fails right after registering the iPhone with a message about the device or the provisioning profile, and your membership is new, wait 24–72 hours and run the same command again; that is Apple's processing delay, not a bug.

### 3d. Install

1. When the build finishes, open its page on `expo.dev` **in Safari on the iPhone** and tap **Install**. Confirm the prompt to install **A Five Focus (Test)**.
2. Tap the new app icon. iOS says **Developer Mode** is required. Go to **Settings → Privacy & Security → Developer Mode**, switch it on, tap **Restart**, and confirm after the restart.
3. If iOS says the developer is untrusted: **Settings → General → VPN & Device Management → your Apple account → Trust**.
4. Open the app. Allow notifications when asked.

## After the first install

- **Run the tests** in [`README.md`](./README.md) and paste the shared text back to me.
- **Updating the app:** I change the code, you run `git pull` in the Codespace and repeat the `eas build` command for that platform. Android replaces the old test app in place. The iPhone build only works on devices registered **before** the build was made.
- **Adding another device later:** repeat 3b, then build again with `--refresh-ad-hoc-provisioning-profile` added (iOS only; it needs an App Store Connect team API key in your Expo account, or an interactive Apple sign-in).
- **Stop the codespace** when you are done (GitHub → Codespaces → ⋯ → Stop) to save your free hours.

## Optional: start builds by pushing a git tag

`.eas/workflows/` contains two workflows that start a build when a tag such as `test-android-1`, `test-ios-1` or `test-all-1` is pushed. They need the GitHub repository linked to your Expo project (expo.dev → project → GitHub) and the credentials from the steps above to exist already. They are **untested** and may not read the workflow file from the branch the tag points at, because GitHub's default branch here is `claude/phase-0-foundations`. Use the `eas build` commands above first.

## If something fails

Paste the last 20 lines of the terminal output. The most likely places:

| Where                      | Symptom                                         | Usual cause                                                                        |
| -------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `eas init`                 | Cannot write the project ID                     | Dynamic app config; add the ID to `app.json` by hand (step 7)                      |
| iOS build                  | Not logged in / team not found                  | Apple membership not active yet                                                    |
| iOS build                  | Device or profile error right after registering | Apple's 24–72 hour processing for new memberships/devices                          |
| iPhone install             | "Unable to install"                             | iPhone was not registered before the build; re-register and rebuild                |
| iPhone launch              | Asks for Developer Mode                         | Part 3d step 2                                                                     |
| Tab install                | Blocked                                         | Install unknown apps not allowed, or Samsung Auto Blocker on                       |
| Notifications never arrive | Permission denied                               | Re-enable in system Settings for the app; on the Tab also check Alarms & reminders |
