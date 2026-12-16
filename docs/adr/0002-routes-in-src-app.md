# ADR 0002 — Routes live in `src/app/`

**Status:** Accepted · **Date:** 2026-12-16 · **Amends:** architecture §4 (directory structure)

## Context

The approved structure placed Expo Router routes in a top-level `app/`. The SDK 58 template and its guidance put routes in `src/app/` and keep all application code under `src/`.

## Decision

Use `src/app/` for routes. Everything else is unchanged and also under `src/` (`features/`, `core/`, `design-system/`, `platform/`, `shared/`). Non-source folders (`supabase/`, `content/`, `e2e/`, `docs/`, `scripts/`) stay at the repository root. The `@/*` alias maps to `src/*`.

## Consequences

Boundary lint rules treat `src/app/**` as the `route` layer. No other architectural change.
