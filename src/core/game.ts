import type { Action, Pos, Room } from './types';

export interface GameState {
  readonly room: Room;
  /** Steps taken in the current loop, 0..loopLength. */
  readonly step: number;
  /** Recorded inputs of finished loops, oldest first. Ghost i replays ghosts[i]. */
  readonly ghosts: readonly (readonly Action[])[];
  /** Inputs of the live player in the current loop. */
  readonly current: readonly Action[];
  /** Ghost positions, parallel to `ghosts`. */
  readonly ghostPos: readonly Pos[];
  readonly playerPos: Pos;
  /** Door open flags, parallel to room.doors. */
  readonly openDoors: readonly boolean[];
  readonly solved: boolean;
}

const DELTA: Record<Action, Pos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  wait: { x: 0, y: 0 },
};

export const samePos = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y;

/** A fresh room: no ghosts, loop 1. */
export function newGame(room: Room): GameState {
  return startLoop(room, []);
}

/** Start of a loop with the given ghost recordings already in the room. */
export function startLoop(room: Room, ghosts: readonly (readonly Action[])[]): GameState {
  const ghostPos = ghosts.map(() => room.start);
  const closed = room.doors.map(() => false);
  return {
    room,
    step: 0,
    ghosts,
    current: [],
    ghostPos,
    playerPos: room.start,
    openDoors: updateDoors(room, closed, [...ghostPos, room.start]),
    solved: false,
  };
}

/** True when the loop has run out of steps without a solve: call endLoop next. */
export function isLoopOver(state: GameState): boolean {
  return !state.solved && state.step >= state.room.loopLength;
}

/** Loops used so far, counting the current one. This is the score. */
export function loopsUsed(state: GameState): number {
  return state.ghosts.length + 1;
}

/**
 * Advance one step. Turn order: ghosts oldest first, then the live player, then world updates.
 * Every move in a step sees the doors as they were after the previous world update.
 * Returns the same state unchanged if the room is solved or the loop is over.
 */
export function step(state: GameState, action: Action): GameState {
  if (state.solved || isLoopOver(state)) return state;
  const { room, openDoors } = state;

  const ghostPos = state.ghostPos.map((pos, i) =>
    tryMove(room, openDoors, pos, state.ghosts[i]?.[state.step] ?? 'wait'),
  );
  const playerPos = tryMove(room, openDoors, state.playerPos, action);

  return {
    ...state,
    step: state.step + 1,
    current: [...state.current, action],
    ghostPos,
    playerPos,
    openDoors: updateDoors(room, openDoors, [...ghostPos, playerPos]),
    solved: samePos(playerPos, room.exit),
  };
}

/** Finish the loop: the attempt becomes the newest ghost and the room resets. */
export function endLoop(state: GameState): GameState {
  if (!isLoopOver(state)) return state;
  return startLoop(state.room, [...state.ghosts, state.current]);
}

/**
 * Play whole loops of inputs, ending each loop that runs out. Missing inputs are padded with
 * 'wait'. Stops early once solved.
 */
export function playLoops(room: Room, loops: readonly (readonly Action[])[]): GameState {
  let state = newGame(room);
  for (const [i, inputs] of loops.entries()) {
    if (i > 0) state = endLoop(state);
    for (let s = 0; s < room.loopLength && !state.solved; s++) {
      state = step(state, inputs[s] ?? 'wait');
    }
    if (state.solved) break;
  }
  return state;
}

/** Plate active flags, parallel to room.plates: active while any actor stands on it. */
export function activePlates(state: GameState): boolean[] {
  const actors = [...state.ghostPos, state.playerPos];
  return state.room.plates.map((p) => actors.some((a) => samePos(a, p.pos)));
}

function isBlocked(room: Room, openDoors: readonly boolean[], pos: Pos): boolean {
  if (pos.x < 0 || pos.y < 0 || pos.x >= room.width || pos.y >= room.height) return true;
  if (room.walls.some((w) => samePos(w, pos))) return true;
  return room.doors.some((d, i) => !openDoors[i] && samePos(d.pos, pos));
}

/** Move if the target tile is free; otherwise stay put. Actors may share tiles. */
function tryMove(room: Room, openDoors: readonly boolean[], from: Pos, action: Action): Pos {
  const d = DELTA[action];
  const to = { x: from.x + d.x, y: from.y + d.y };
  return action === 'wait' || isBlocked(room, openDoors, to) ? from : to;
}

/**
 * A plate is active while any actor stands on it. A door is open while all its linked plates
 * are active, and it cannot close on an occupied tile.
 */
function updateDoors(room: Room, wasOpen: readonly boolean[], actors: readonly Pos[]): boolean[] {
  const occupied = (pos: Pos) => actors.some((a) => samePos(a, pos));
  return room.doors.map((door, i) => {
    const linked = room.plates.filter((p) => p.link === door.link);
    const powered = linked.every((p) => occupied(p.pos));
    return powered || (wasOpen[i] === true && occupied(door.pos));
  });
}
