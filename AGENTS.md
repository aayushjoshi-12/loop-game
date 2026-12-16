# AGENTS.md

Guidance for contributors and coding agents working in this repository. `CLAUDE.md` imports this
file, so Claude Code and other agents share one source. Private, owner-only rules live in
`CLAUDE.local.md` (gitignored). **This file is the source of truth for the game rules**: if a rule
changes, change it here first, then update code and tests to match.

## Project

**Loop** (working title). A step-based puzzle game for PC, browser and phone. You can't solve a room alone, so you team up with your own past attempts. When a loop ends, the room resets and your last attempt replays as a ghost beside you. Solve each room in as few loops as possible.

Founding scope: [`context/v0/README.md`](./context/v0/README.md). Stack decision:
[`docs/adr/0001-stack.md`](./docs/adr/0001-stack.md). Milestones:
[`docs/build-plan.md`](./docs/build-plan.md).

## Tech stack

- TypeScript (strict), Vite, Phaser 3 for rendering and input.
- Vitest for tests. ESLint + Prettier.
- One codebase. Web build first. Later: Capacitor for Android/iOS, Tauri + steamworks-rs (Rust side) for Steam (owner decision 2026-12-14: Tauri, not Electron, for a much smaller build).
- No backend until milestone 7. Friend links encode everything in the URL.

## Architecture rules

- `src/core/` is pure game logic: no Phaser, no DOM, no randomness, no clock. Everything in it must be deterministic and unit-tested.
- `src/render/` and `src/scenes/` draw the core state and turn input into core actions. They never change game rules.
- `src/levels/` holds room JSON files. `src/tools/` holds the solver and level validator (run with Node, also used in tests).
- Same inputs must always give the same result on every platform. Never use floating-point positions in core; grid integers only.

## Game rules (source of truth)

- A room is a grid (6x6 to 10x10) with a start tile, an exit tile and a loop length `L` (8 to 30 steps).
- Each step the live player chooses one action: up, down, left, right, or wait.
- When `L` steps pass, the loop ends: the room resets to its start state, the finished attempt becomes a ghost, and a new loop starts. All ghosts replay their recorded actions from step 0, in sync with the live player.
- Every move in a step sees doors as they were after the previous step's world update.
- Ghosts replay inputs, not positions. If the world changed and a ghost's move is blocked, it stays put that step and continues with its next recorded action.
- Turn order inside a step: ghosts in loop order (oldest first), then the live player, then world updates (plates, doors, lasers).
- The room is solved when the live player stands on the exit tile.
- Score = number of loops used. Each room has a `par` (minimum loops, found by the solver) and earns stars at par, par+1, par+2.
- Actors (player and ghosts) may share a tile, except on paradox tiles (added later).
- Moves within a step see doors and laser beams as they were after the previous world update;
  boxes and actor positions update as each actor moves (so a ghost's push happens before yours).

Elements, introduced in this order (one new element about every 10 rooms):

1. Walls, exit.
2. Pressure plate: active while any actor or box is on it.
3. Door: open while its linked plate(s) are active. A door cannot close on an occupied tile.
   Door `A` links to every plate `a`; with several plates, all must be active.
4. Box: pushed by moving into it; blocked if the tile beyond is not free (wall, closed door,
   another box, or any actor). Boxes press plates and keep doors from closing on them.
5. One-way tiles: can be entered only moving in the arrow's direction, and never left moving
   against it. Applies to boxes too.
6. Laser: an emitter on a wall fires a beam that stops before the first wall, closed door, box or
   actor. Actors cannot step into a lit tile; boxes can (and then block the beam). An actor
   already in the beam's path (it got there while the beam was blocked) blocks it beyond.
7. Conveyor: moves whatever stands on it one tile after the turn.
8. Paradox tile: the live player may not share it with their own ghost (move is blocked).

## Look and feel

Owner decision 2026-12-16: the game has a story, pixel-art sprites and on-screen instructions
(this replaces the earlier "abstract, no text" direction).

- **Story:** Dave from Accounts is trying to leave work at 4:59 PM on a Friday. Management's broken
  Time Synergy Device keeps rewinding the office; every rewind leaves a Past Dave who repeats
  exactly what Dave did. The exit is the elevator. Tone: dry, absurd office humour. All text lives
  in `src/story/` (room titles and memos, chapters, intro, ending, quips), unit tested.
- **Art:** hand-made 16x16 pixel art in `src/render/sprites/art.ts` (character maps, tested),
  turned into nearest-neighbour textures at boot. Fonts: Pixelify Sans, with digits from
  Silkscreen (its 2 and 5 look like 8 and S); both OFL, `public/fonts/`.
- **Teaching:** step-by-step coach bubbles in rooms 1-3 (`src/story/coach.ts`), a card the first
  time each element appears, a How to play screen, and hover tooltips for every tile and button.
- Past Daves are colour-tinted, numbered and drawn with VHS scanlines; the live Dave is in full colour.
- A step counter bar shows steps left in the loop. Rewinds play a VHS "REWIND" effect.
- Celebration size scales with the result. Sound effects are synthesised (`src/render/sfx.ts`).
- Soundtrack "Clocking Out" (`src/render/music.ts`): an original retro chiptune funk loop, also
  synthesised live (no audio files). Bright on the title screen, low-passed in rooms, tape-stop on
  rewind. One button cycles music+sound / sound only / mute.

## Things we never add

Loot boxes, energy timers, countdown sales, paid shortcuts past hard rooms, or anything that tracks or targets ads at children.

## Commands

```bash
make install             # npm ci
make run                 # npm run dev: Vite dev server
make check               # lint (eslint + prettier) + typecheck + tests + validate rooms
make build               # production web build into dist/
make solve R=src/levels/<file>.json   # = npm run solve -- <file>: prove solvable, print par
make help                # every target
```

`npm run dev`, `npm test`, `npm run solve -- <file>` and `npm run validate` also work directly.

## Room files

`src/levels/*.json`: `{ "id", "name"?, "loopLength", "par"?, "grid": [rows], "lasers"? }`. Grid
chars: `#` wall, `.` floor, `S` start, `E` exit, `a`-`h` plate, `A`-`H` door, `*` box,
`> < ^ v` one-way. `lasers: [{ "x", "y", "dir" }]`, each on a `#` tile. Parsed and checked by
`parseRoom` in `src/core/room.ts`.

## Solver

`src/tools/solver.ts` finds exact par: for k = 1, 2, ... it runs one BFS over the joint state
(step, all actor positions, door states) for k simultaneous input sequences. Budget-capped; it
reports `capped` rather than guess. **It treats ghosts as interchangeable
(`GHOSTS_INTERCHANGEABLE`)**, which is only sound while actors never block or push each other:
switch it off when adding boxes or paradox tiles. Every campaign room's stored `par` is
re-checked by `src/tools/campaign.test.ts`. `npm run solve -- <file> --write` stores par and the
solution (`"solution": ["RRW..."]`, used by the hint ghost). Re-run it after editing any room.

## Directory map

```
.
├── AGENTS.md  CLAUDE.md          # agent guide (CLAUDE.md imports AGENTS.md); CLAUDE.local.md is private
├── README.md  CHANGELOG.md
├── Makefile                      # install / check / fmt / run / build / solve / smoke
├── index.html  vite.config.ts    # Vite entry + config (Vitest config lives in vite.config.ts)
├── context/v0/README.md          # founding scope
├── docs/                         # index in docs/README.md; build-plan.md = milestones 0-8
├── src/
│   ├── main.ts                   # creates the Phaser.Game
│   ├── core/                     # pure deterministic rules, unit tested (*.test.ts next to code)
│   ├── render/                   # draws core state (Phaser)
│   ├── scenes/                   # Phaser scenes; input -> core actions
│   ├── levels/                   # room JSON; index.ts = CAMPAIGN order (room-NNN); daily/ = Daily Loop list
│   ├── analytics/                # event wrapper: track(); sinks (console dev, provider prod)
│   ├── platform/                 # browser adapters (localStorage progress)
│   └── tools/                    # solver + validator (Node via tsx, also used in tests)
└── tmp/                          # gitignored: tickets/ plans/ handoff/ smoke_tests/
```

## Quality gates

`make check` runs ESLint + Prettier check, `tsc` (strict), Vitest and the room validator. **Run it
before every commit.** ESLint enforces core purity: no `phaser` import, no `Math.random`,
`Date.now`, `window`, `document` or timers under `src/core/`. Don't add `eslint-disable` or
`@ts-expect-error` without a one-line reason.

- Write or update tests in `src/core` before changing rules.
- Smoke tests (`tmp/smoke_tests/`) start the real dev server / real build and hit it over HTTP.

## Commit and branch conventions

- Conventional Commits: `feat(core): ...`, `feat(render): ...`, `feat(levels): ...`, `chore(setup): ...`.
  Scopes: `core`, `render`, `scenes`, `levels`, `tools`, `setup`, `docs`. Small commits, one feature each.
- Create new commits rather than amending.
- Docs ship with the change: `docs/`, README, `CHANGELOG.md` `[Unreleased]`.

## Privacy

Never commit secrets. `.env`, `tmp/` are gitignored. Analytics must never track or target ads at
children: the first-launch age question puts anyone possibly under 16 in child-safe mode (no
analytics sent). See `docs/adr/0002-analytics-and-child-safety.md`.

## Where to read more

| Question                               | Doc                      |
| -------------------------------------- | ------------------------ |
| Scope of the project                   | `context/v0/README.md`   |
| Stack decision + rejected alternatives | `docs/adr/0001-stack.md` |
| Milestones and prompts                 | `docs/build-plan.md`     |
| Where is everything documented?        | `docs/README.md`         |
