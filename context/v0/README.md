# Initial concept — v0

## Premise

Loop is a step-based grid puzzle game for PC, browser and phone. No room can be solved alone: when a
loop of `L` steps ends, the room resets and your finished attempt replays as a ghost beside you. You
solve each room by cooperating with your own past attempts, in as few loops as possible. A
commercial indie game, web build first, then Android/iOS (Capacitor) and Steam (Tauri).

## User

Puzzle players on phone and PC who like short, clever rooms (Baba-Is-You / Snakebird audience, but
gentler onboarding). Must be playable with no text, by all ages.

## Job to be done

Give the player a "my past selves and I pulled that off" moment in a 1 to 3 minute room, then make
that moment shareable (replay clips, daily room, friend links).

## Core entities

- `Room` — grid 6x6..10x10, start, exit, loop length `L` (8..30), elements, `par`.
- `Action` — up / down / left / right / wait.
- `Actor` — the live player or a ghost; ghosts replay recorded actions, not positions.
- `Loop` — one attempt of `L` steps; finished loops become ghosts.
- `GameState` — step index, actor positions, element states, recorded loops.
- Elements — wall, exit, plate, door, box, one-way, laser, conveyor, paradox tile.

## Pipeline / main flow

```
input -> Action -> core.step(state) [ghosts oldest-first, live player, world update]
      -> render -> (L steps) loop reset -> ghost added -> ... -> live player on exit -> stars
```

## Non-goals

- No backend before milestone 7; friend links encode everything in the URL.
- No loot boxes, energy timers, countdown sales, paid shortcuts, or child-targeted ad tracking.
- No real-time action: everything is turn-based and deterministic.

## Open decisions

- D1: Solver search strategy and caps (milestone 3).
- D2: Analytics backend, GameAnalytics vs Firebase (milestone 4). Wrapper built; provider pending owner.
- D3: Friend link encoding format (milestone 6).
