# Changelog

## [Unreleased]

- Milestone 1: core simulation in `src/core` (walls, exit, plates, doors, ghosts, loop reset, turn
  order, solved check) with 26 tests; room JSON format with `parseRoom`; `room-001.json`;
  `npm run validate` now parses every room. Steam wrapper changed to Tauri (ADR 0001).

- Milestone 0: Vite + TypeScript (strict) + Phaser 3 project with an empty scene, Vitest, ESLint
  (with core-purity rules) and Prettier; `solve` and `validate` script stubs; repo scaffold
  (docs, ADR 0001, Makefile).
