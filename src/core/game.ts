import type { Action, Direction, Pos, Room } from './types';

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
  /** Box positions, parallel to room.boxes (boxes keep their identity). */
  readonly boxes: readonly Pos[];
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

const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export const samePos = (a: Pos, b: Pos): boolean => a.x === b.x && a.y === b.y;
const add = (p: Pos, d: Pos): Pos => ({ x: p.x + d.x, y: p.y + d.y });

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
    boxes: room.boxes,
    openDoors: updateDoors(room, closed, [...ghostPos, room.start], room.boxes),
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
 * Every move in a step sees doors and laser beams as they were after the previous world update;
 * boxes and actor positions update as each actor moves.
 * Returns the same state unchanged if the room is solved or the loop is over.
 */
export function step(state: GameState, action: Action): GameState {
  if (state.solved || isLoopOver(state)) return state;
  const { room, openDoors } = state;
  const lit = litTiles(state);
  const actors: Pos[] = [...state.ghostPos, state.playerPos];
  const boxes: Pos[] = [...state.boxes];
  const inputs: Action[] = [
    ...state.ghostPos.map((_, i) => state.ghosts[i]?.[state.step] ?? 'wait'),
    action,
  ];

  inputs.forEach((input, i) => {
    const from = actors[i];
    if (from) actors[i] = moveActor(room, openDoors, lit, actors, boxes, from, input);
  });

  const playerPos = actors.pop() ?? state.playerPos;
  return {
    ...state,
    step: state.step + 1,
    current: [...state.current, action],
    ghostPos: actors,
    playerPos,
    boxes,
    openDoors: updateDoors(room, openDoors, [...actors, playerPos], boxes),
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

/** Plate active flags, parallel to room.plates: active while any actor or box is on it. */
export function activePlates(state: GameState): boolean[] {
  const things = [...state.ghostPos, state.playerPos, ...state.boxes];
  return state.room.plates.map((p) => things.some((a) => samePos(a, p.pos)));
}

/**
 * Tiles lit by laser beams, as a set of `y * width + x`. A beam starts next to its emitter and
 * stops before the first wall, closed door, box, actor or the grid edge.
 */
export function litTiles(state: GameState): Set<number> {
  const { room } = state;
  const lit = new Set<number>();
  const actors = [...state.ghostPos, state.playerPos];
  for (const laser of room.lasers) {
    let p = add(laser.pos, DELTA[laser.dir]);
    while (
      inBounds(room, p) &&
      !isWall(room, p) &&
      !isClosedDoor(room, state.openDoors, p) &&
      !state.boxes.some((b) => samePos(b, p)) &&
      !actors.some((a) => samePos(a, p))
    ) {
      lit.add(p.y * room.width + p.x);
      p = add(p, DELTA[laser.dir]);
    }
  }
  return lit;
}

/** The direction of a one-way tile at `pos`, if any. */
export function oneWayAt(room: Room, pos: Pos): Direction | undefined {
  return room.oneWays.find((o) => samePos(o.pos, pos))?.dir;
}

function inBounds(room: Room, p: Pos): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < room.width && p.y < room.height;
}

function isWall(room: Room, p: Pos): boolean {
  return room.walls.some((w) => samePos(w, p));
}

function isClosedDoor(room: Room, openDoors: readonly boolean[], p: Pos): boolean {
  return room.doors.some((d, i) => !openDoors[i] && samePos(d.pos, p));
}

/** Terrain check shared by actors and boxes: bounds, walls, closed doors and one-way rules. */
function terrainAllows(
  room: Room,
  openDoors: readonly boolean[],
  from: Pos,
  to: Pos,
  dir: Direction,
): boolean {
  if (!inBounds(room, to) || isWall(room, to) || isClosedDoor(room, openDoors, to)) return false;
  const enter = oneWayAt(room, to);
  if (enter && enter !== dir) return false;
  const leave = oneWayAt(room, from);
  return !(leave && leave === OPPOSITE[dir]);
}

/**
 * Move one actor, pushing a box if one is in the way. The box needs a free tile beyond: no wall,
 * closed door, other box or actor. Actors may share tiles; actors may not step into a laser beam,
 * but boxes may (and then block it from the next step on).
 */
function moveActor(
  room: Room,
  openDoors: readonly boolean[],
  lit: ReadonlySet<number>,
  actors: readonly Pos[],
  boxes: Pos[],
  from: Pos,
  action: Action,
): Pos {
  if (action === 'wait') return from;
  const to = add(from, DELTA[action]);
  if (!terrainAllows(room, openDoors, from, to, action)) return from;
  if (lit.has(to.y * room.width + to.x)) return from;
  const boxIdx = boxes.findIndex((b) => samePos(b, to));
  if (boxIdx >= 0) {
    const beyond = add(to, DELTA[action]);
    if (!terrainAllows(room, openDoors, to, beyond, action)) return from;
    if (boxes.some((b) => samePos(b, beyond)) || actors.some((a) => samePos(a, beyond)))
      return from;
    boxes[boxIdx] = beyond;
  }
  return to;
}

/**
 * A plate is active while any actor or box stands on it. A door is open while all its linked
 * plates are active, and it cannot close on a tile holding an actor or a box.
 */
function updateDoors(
  room: Room,
  wasOpen: readonly boolean[],
  actors: readonly Pos[],
  boxes: readonly Pos[],
): boolean[] {
  const occupied = (pos: Pos) =>
    actors.some((a) => samePos(a, pos)) || boxes.some((b) => samePos(b, pos));
  return room.doors.map((door, i) => {
    const linked = room.plates.filter((p) => p.link === door.link);
    const powered = linked.every((p) => occupied(p.pos));
    return powered || (wasOpen[i] === true && occupied(door.pos));
  });
}
