# Loop build plan for Claude Code

Eight milestones, each one session or a few. The milestones line up with the gates in the research doc: you test with real players after milestones 4, 5 and 6 before building more.

## Before you start

1. Install Node.js 20 or later, git, and Claude Code.
2. Make a folder called `loop`, put `CLAUDE.md` from this pack in it, then run `git init` and `claude` inside it.
3. Accounts you need only later: itch.io (free, milestone 4), Google Play and Apple developer accounts (milestone 7), Steamworks (milestone 7). Check their current fees when you get there.

## How to work with Claude Code

- Start each milestone in plan mode (Shift+Tab) so Claude proposes a plan before it writes code. Approve or adjust it.
- One milestone per session. Run `/clear` between milestones; `CLAUDE.md` carries the context.
- Paste the prompt for the milestone, then let it work. Ask it to run the tests and show you the result.
- After each milestone, play it yourself for 10 minutes and commit: `git commit -am "milestone N"`.
- If a rule feels wrong while playing, change it in `CLAUDE.md` first, then ask Claude to update code and tests to match.

## Milestone 0: Project setup (about half a day)

**Done when:** `npm run dev` shows an empty Phaser scene and `npm test` passes.

> Set up this project as described in CLAUDE.md: Vite + TypeScript (strict) + Phaser 3, Vitest, ESLint and Prettier. Create the folders src/core, src/render, src/scenes, src/levels and src/tools. Add the npm scripts listed in CLAUDE.md (solve and validate can be stubs for now). Add one passing placeholder test. Run the dev server and the tests and tell me the results.

## Milestone 1: The core simulation (2 to 4 days)

**Done when:** tests prove that a room needing two people can be solved in two loops.

> Build the pure game logic in src/core following the rules in CLAUDE.md, with elements 1 to 3 only (walls, exit, pressure plates, doors). I need: a Room type loaded from JSON, a GameState, a step(state, action) function, loop reset that turns the finished attempt into a ghost, ghost replay of recorded actions, the turn order from CLAUDE.md, and a solved check. Write Vitest tests first for: moving, walls blocking, a plate opening a door only while occupied, a door that cannot close on an actor, a ghost replaying its inputs, a blocked ghost waiting then continuing, and a two-loop solution to a room with one plate and one door. Make all tests pass.

## Milestone 2: Make it playable (2 to 3 days)

**Done when:** you can play one room with keyboard, mouse or touch, and watch your ghosts.

> Add rendering and input in src/render and src/scenes using Phaser. Draw the grid, walls, plate, door, exit, the live player and numbered, colour-coded ghosts. Input: arrow keys and WASD on PC, swipe or tap-adjacent-tile on touch, space or a button to wait, R to restart the room, Z to undo the last step within the current loop. Show a step bar for steps left in the loop and the loop count. Animate each step in about 120 ms and the loop reset in about 400 ms. Keep all rules in src/core; the scene only calls step(). Load the room from src/levels/room-001.json.

## Milestone 3: Rooms, solver and validator (3 to 5 days)

**Done when:** 10 rooms load in order, and every room is proven solvable with its par printed.

> 1. Define the room JSON schema with a TypeScript type and a validator (npm run validate) that checks every file in src/levels: grid size, one start, one exit, linked plates and doors exist, loop length in range.
> 2. Write a solver in src/tools (npm run solve) that finds the minimum number of loops for a room. Search loop by loop: for loop k, breadth-first search over the live player's action sequences of length L with the earlier ghosts fixed, and keep candidate ghost sets. Cap the search so it finishes in under a minute; if it hits the cap, say so instead of guessing.
> 3. Design 10 rooms that teach plates and doors gently: rooms 1 to 3 need 1 to 2 loops, room 10 needs 3. Run the solver on each and store the par in the file.
> 4. Add a simple room select and stars for par, par+1 and par+2.

Tip: ask Claude to print each room as ASCII so you can review designs without opening the game.

## Milestone 4: Playtest build (Gate 1) (2 days)

**Done when:** a link on itch.io works on PC and phone, and 5 to 10 people have played it with no tutorial.

> Add analytics events from the research doc's list, using a small wrapper in src/analytics that logs to the console in dev and to GameAnalytics (or Firebase) in production: session_start, session_end, room_start, room_complete (loops, steps), room_quit, loop_reset, undo, restart. Add a first-room hint that is only an animated arrow, no text. Build for the web and make it run well on a mid-range Android phone browser. Give me the steps to upload it to itch.io as an HTML5 game.

Then: watch 5 to 10 people play without helping. Write down every place they get stuck. Pass if most solve room 1 alone and want another.

## Milestone 5: The replay clip and ad test (Gate 2) (3 to 4 days)

**Done when:** you have three 15-second vertical videos, one per ad angle, made from real gameplay.

> Build a replay exporter: after a room is solved, re-run the simulation from the recorded inputs and render all loops playing together in a 1080x1920 vertical canvas, then record it with MediaRecorder to a WebM file with a Save button. Add an option for a short "fail, then fix" sequence (loop 1 alone, then the final loop with all ghosts). The replay must come from the deterministic sim, not a screen recording.

Then: cut the three ad angles from the research doc (satisfying replay, fail then fix, friend challenge) and run the cheap ad test. Only continue if one angle installs at or below recent puzzle tests.

## Milestone 6: Prototype with daily room and friend links (Gate 3) (2 to 3 weeks)

**Done when:** 30 rooms, a Daily Loop, share cards and friend links work, and day-1 and day-7 retention are measured.

> 1. Add elements 4 to 6 (boxes, one-way tiles, lasers) to src/core with tests, then grow the campaign to 30 rooms, solver-checked.
> 2. Daily Loop: pick the room for each date from a fixed list in src/levels/daily, the same for everyone in UTC. Track a streak that survives one missed day.
> 3. Share card: after the Daily Loop, copy text like "Loop #212 solved in 3 loops" plus a row of coloured squares (one per loop), with no spoilers, and a link.
> 4. Friend links with no server: encode the room id and the sender's recorded inputs in the URL (compact, URL-safe). Opening the link loads the room with those ghosts already in it. Modes: "Finish my loop" (continue from their ghosts) and "Beat my loops" (their count shown, their solution shown only after you solve).
> 5. Save progress in local storage with a version number.

Then: wrap it for Android with Capacitor, release to a small test audience plus a web portal, and check the gate numbers (day-1 retention 38%+, more than 2,000 seconds of play by day 7, 98% finishing early rooms, crash rate under 1.09%).

## Milestone 7: Platforms and money (Gate 4, soft launch) (3 to 5 weeks)

**Done when:** a Steam demo, an Android build with ads and a one-time unlock, and the web build all run from one codebase.

> 1. Mobile: add AdMob through a Capacitor plugin. Rewarded ad only for an extra hint ghost; interstitial only after a solved room, never in the first 15 rooms, with spacing set by remote config. Add a one-time "full game" purchase that removes ads (use RevenueCat or the store billing plugin). Add a neutral age question on first launch and a child-safe mode with contextual ads only and no ad IDs.
> 2. Steam: wrap the web build with Tauri and steamworks-rs (changed from Electron + steamworks.js, see ADR 0001), add achievements and a free demo build with the first world only.
> 3. Hint ghost: the solver's first loop, shown as a faint ghost.
> 4. Cosmetics: ghost trail and colour palette unlocks, sold at real-money prices with no random packs.

Then: soft launch in the UK, the Nordics or Poland, and check retention against roughly 35% / 15% / 5% at day 1 / 7 / 30.

## Milestone 8: Launch and after

- Full campaign of about 150 rooms in 10 worlds, using the solver to check every one.
- Localise the few strings into 10 or more languages.
- Plan a new 20-room world every 6 to 8 weeks, and a room editor once players ask for more.

## When you are stuck

- A bug in the rules: ask Claude to write a failing test that reproduces it first, then fix it.
- A room feels bad: ask Claude to print it as ASCII with the solver's solution, step by step.
- The code is getting messy: ask Claude to review src/core for anything that breaks the rules in CLAUDE.md.
