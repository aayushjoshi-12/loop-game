# 0002 — Analytics provider and child-safe mode

- Status: **Accepted**
- Date: 2026-12-14

## Context

Playtest gates need retention and per-room funnels. The game must never track or target ads at
children (AGENTS.md "Things we never add").

## Decision

- **GameAnalytics** (free, game-focused, no advertising ID on web) via `src/analytics/gameanalytics.ts`.
  The SDK is lazy-loaded; keys come from `VITE_GA_GAME_KEY` / `VITE_GA_SECRET_KEY` at build time.
- A **neutral first-launch age question** (year of birth, no default). Anyone who could be under
  16 is **child-safe**: no analytics are sent (and later: contextual ads only, no ad IDs).
- Events are buffered until the age answer, then replayed into the chosen sink.

## Rejected alternatives

- Firebase Analytics: pairs with AdMob, but heavier and stricter child-data handling.

## Consequences

- Day-1/day-7 retention comes from the GameAnalytics dashboard once keys are set.
- Under-16 players are invisible in analytics; playtest numbers reflect 16+ only.
