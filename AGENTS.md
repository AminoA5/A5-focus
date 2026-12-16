This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Tabs: import `Tabs` from `expo-router/js-tabs` (the `expo-router` export is deprecated). Our tab bar is a custom floating bar (`FloatingTabBar`).
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or an EAS build (this project has no development-client profile; use `eas build --profile device-test`, see `docs/spikes/INSTALL.md`).
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## A Five Focus — project rules

Read `docs/architecture.md` (approved architecture and roadmap) and `docs/adr/` (decisions made while building) before changing structure. Amendments to the architecture are recorded in ADRs and in the "Amendments" section of the architecture doc.

- **Layering is enforced by lint** (`eslint.config.js`): `app` → `features` → `design-system`/`core`/`platform`/`shared`. `design-system` and `core` must not import features or routes. Run `npm run lint`.
- **Pure domain logic** (timer reducer, rewards, planner, room grid/placement/sorting) lives in `domain/` folders with no React or native imports, and is unit-tested.
- **Never fake functionality.** If a feature is not built, say so (see `PhasePlaceholder`). Do not add mock data that makes a screen look finished.
- **Local-first and sync-ready:** client-generated UUIDs, `created_at`/`updated_at`, soft deletes (`deleted_at`), UTC timestamps plus IANA time zone.
- **Design:** white-dominant, opaque content surfaces; glass only for floating chrome via `GlassSurface`. Use semantic tokens from `@/design-system`, never raw hex in screens.
- **Check before finishing:** `npm run check` (typecheck + lint + tests). Format with `npm run format`.
- **Production** bundle identifiers are intentionally unset until the owner chooses them (they are permanent once published). Test builds (`eas build --profile device-test`, `APP_VARIANT=test`) get a separate `.test` identifier from `app.config.ts`; see `docs/adr/0005`. Build and install steps for the owner's devices: `docs/spikes/INSTALL.md`.
