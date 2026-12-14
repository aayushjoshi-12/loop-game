# Architecture

## Components

- **Web app** (`index.html`, `src/main.ts`): Vite dev server on :5173 (`make run`); static `dist/` build.
- **Core** (`src/core`): pure deterministic game rules. Input: room + actions. Output: new state.
- **Render / scenes** (`src/render`, `src/scenes`): Phaser drawing and input mapping. Never change rules.
- **Tools** (`src/tools`): `solve.ts` (par finder), `validate.ts` (room checker). Run with `tsx`.

## Data flow

1. Scene turns key/touch into an `Action`.
2. `step(state, action)` in `src/core/game.ts` moves ghosts (oldest first), then the live player, then updates the world.
3. Renderer animates the diff (~120 ms per step, ~400 ms loop reset).
4. When `isLoopOver(state)`, the scene plays the reset animation and calls `endLoop(state)`: the
   attempt becomes a ghost and the room resets. `playLoops(room, loops)` runs whole loops (tests, solver).

## Config layering

None yet: rooms come from `src/levels/*.json`. Remote config arrives in milestone 7.
