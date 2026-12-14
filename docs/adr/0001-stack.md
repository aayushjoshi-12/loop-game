# 0001 — Stack selection

- Status: **Accepted**
- Date: 2026-12-14

## Context

One codebase must ship to web, Android/iOS and Steam. The simulation must be deterministic across
platforms (replays, solver, friend links all re-run recorded inputs). Small team, fast iteration.

## Decision

- **Language / tooling:** TypeScript (strict, `noUncheckedIndexedAccess`), Vite, Node 20+, `tsx` for tools.
- **Rendering / input:** Phaser 3, only in `src/render` and `src/scenes`.
- **Core:** pure TS in `src/core`: integer grid, no Phaser/DOM/clock/randomness (ESLint-enforced).
- **Tests / quality:** Vitest, ESLint (typescript-eslint strict), Prettier.
- **Storage:** localStorage with a version number (milestone 6). No backend until milestone 7.
- **Deploy:** static web build (itch.io); later Capacitor (mobile), Tauri + steamworks-rs (Steam; chosen over Electron, ~100 MB lighter).

## Rejected alternatives

- Unity / Godot — heavier web builds and a second language for tooling; the solver and validator
  share code with the game more easily in one TS codebase.
- Plain Canvas — Phaser gives input, scaling, tweens and scenes for free.
- Floating-point positions in core — risk of cross-platform divergence; grid integers only.

## Consequences

- Phaser is ~1.2 MB minified; the chunk-size warning limit is raised to 1600 KB. Split if mobile load
  time becomes a problem.
- Core logic is testable in Node without a browser.
