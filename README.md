# A Five Focus

_Every time you focus, you build your world._

A premium study-productivity app combined with a cozy virtual home-building game. React Native + Expo (SDK 58) + TypeScript + Expo Router, iOS-first with full Android support.

## Status

**Phase 0 — foundations.** The app shell (five tabs, floating glass tab bar), design tokens and primitives exist. **No product feature is implemented yet**; each tab states honestly which phase it belongs to. Placeholder icon and splash assets are the stock Expo ones until real artwork exists.

- Architecture and roadmap: [`docs/architecture.md`](docs/architecture.md)
- Decisions made while building: [`docs/adr/`](docs/adr/)
- Phase 0 spike status (what is done, what still needs a device): [`docs/adr/0004-phase-0-status.md`](docs/adr/0004-phase-0-status.md)

## Getting started

```bash
npm install
npx expo start
```

Use a **development build** (`expo-dev-client`) for anything with custom native code; Expo Go is only a scratchpad. iOS builds need macOS or EAS.

```bash
npm run check        # typecheck + lint (incl. architecture boundaries) + tests
npm run typecheck
npm run lint
npm test
npm run format
```

In development builds, `/dev/gallery` (opened as a modal route) shows the design tokens and compares the glass fallbacks.

## Structure

```
src/app/            Expo Router routes (thin wiring only)
src/design-system/  tokens + primitives (GlassSurface, Button, Card, FloatingTabBar, …)
src/features/       feature modules (created as each phase lands)
src/core/           db, sync, supabase, time (created in Phases 1 and 4)
src/platform/       iOS / Android specific adapters
src/shared/         small cross-cutting utilities
docs/               architecture and ADRs
```

Layering is enforced by ESLint (`eslint.config.js`).
