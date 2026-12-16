# Changelog

## [Unreleased]

- Fix: moves typed during an animation are now buffered in order instead of only the latest one
  kept, so fast play no longer drops or reorders moves (which also changed what Past Daves did).
- Fix: the laser element card crashed on a missing `beam` sprite; a test now checks every sprite
  the story screens use.
- Fix: pressing Enter on the last room's result skipped the first ending panel.
- Digits now use Silkscreen (OFL): Pixelify Sans's 2 and 5 read as 8 and S.

- Art, story and instructions pass: pixel-art sprites (Dave, Past Daves with VHS scanlines, office
  carpet and walls with decorations, buttons, doors, Gary's boxes, one-way paint, lasers, elevator),
  Pixelify Sans font, title screen with a looping parade, story intro, four chapter cards, element
  cards, an ending, a memo and title for every room, Past Dave one-liners, a REWIND effect,
  synthesised sound effects with a mute toggle, tutorial coach in rooms 1-3, How to play screen,
  hover tooltips for every tile and button, labelled controls with key hints, a story result
  panel, a chapter-grouped room list, and sprite-based replay videos with branding. New keys:
  H hint, Esc rooms, ? help, M sound.
- Soundtrack "Clocking Out": original chiptune funk (E Dorian, 104 BPM, swung), synthesised live;
  lo-fi in rooms, tape-stop on rewind. The sound button cycles music+sound / sound only / mute.

- Desktop app via Tauri 2 (`make desktop`, `.github/workflows/desktop.yml` for macOS/Windows/Linux),
  app icon, new-user README, tester guide and playtest guide. Private GitHub repo; Pages workflow
  made manual (Pages needs a public repo or GitHub Pro).

- Milestone 7 (account-free part): GameAnalytics sink (lazy-loaded, keys via `VITE_GA_*`), neutral
  first-launch age question with child-safe mode (under 16: no analytics), ghost colour palettes
  and ghost trail unlocked by stars, GitHub Pages deploy workflow (`docs/hosting.md`), ADRs 0002 and 0003. Ads, purchases, Steam/Tauri and native builds deferred (ADR 0003).

- Milestone 6: boxes, one-way tiles and lasers; campaign grown to 30 solver-checked rooms (new
  element about every 10 rooms) plus 14 Daily Loop rooms; Daily Loop with streak (one missed day
  forgiven); spoiler-free share text; server-free friend links (Finish my loop / Beat my loops);
  progress v2 with migration; Capacitor Android project. Every room stores its par solution, which
  powers the new hint ghost.

- Milestone 5: replay exporter. After a solve, the camera button opens a 1080x1920 preview that is
  re-simulated from the recorded inputs (`core/replay.ts`), with two modes: all loops together, and
  fail-then-fix (loop 1 alone, then the final loop). Records with MediaRecorder (WebM VP9/VP8, MP4
  on Safari), fixes the missing WebM duration, Save and (where supported) Share. Fits ~15 s max.

- Milestone 4: analytics wrapper (`src/analytics`) with session_start/end, room_start/complete/quit,
  loop_reset, undo, restart; console sink in dev, no-op in production until a provider is chosen.
  Text-free hint arrow in room 1 (plate in loop 1, exit after). Renders at device pixel ratio
  (capped 2x) for sharp phones; touch/zoom/overscroll locked. `make zip` + `docs/itch-upload.md`.
  Measured: 60 fps steady with 4x CPU throttle on a phone viewport; zip is ~320 KB.

- Milestone 3: exact solver (`npm run solve`, ASCII frames, `--write` stores par), validator for
  every room file, 10 solver-checked rooms (par 2 for rooms 1-8, par 3 for 9-10), room select
  with stars (par / +1 / +2), result panel, versioned progress in localStorage, next room unlocks
  after a solve. First launch goes straight into room 1.

- Milestone 2: playable room. `PlayScene` + `RoomView` draw the grid, walls, plates, doors, exit,
  the live player and numbered colour-coded ghosts, a step bar and loop dots. Input: arrows/WASD,
  space (wait), Z (undo within the loop), R (restart), swipe, tap-adjacent-tile, icon buttons.
  120 ms steps, 400 ms loop reset. `Session` (undo history) in core.

- Milestone 1: core simulation in `src/core` (walls, exit, plates, doors, ghosts, loop reset, turn
  order, solved check) with 26 tests; room JSON format with `parseRoom`; `room-001.json`;
  `npm run validate` now parses every room. Steam wrapper changed to Tauri (ADR 0001).

- Milestone 0: Vite + TypeScript (strict) + Phaser 3 project with an empty scene, Vitest, ESLint
  (with core-purity rules) and Prettier; `solve` and `validate` script stubs; repo scaffold
  (docs, ADR 0001, Makefile).
