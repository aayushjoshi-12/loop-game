/**
 * Exact par finder.
 *
 * Key fact: a ghost replays inputs, and any input sequence can be recorded in any earlier loop
 * (inputs are never refused, only blocked). So a room is solvable in k loops exactly when there are
 * k input sequences such that, simulating all k actors together from step 0 (ghosts 1..k-1 in
 * loop order, then the live player), the live player reaches the exit within L steps. Earlier loops
 * never need to be simulated: had one of them reached the exit, a smaller k would already work.
 *
 * So for k = 1, 2, ... we run one breadth-first search over the joint state
 * (step, every actor's position, door states). That key is exact: the next state depends only on
 * it and the inputs chosen this step. The first k with a reachable solve is the par.
 *
 * Pruning: ghosts are interchangeable when the room allows it (see ghostsInterchangeable), and per actor, a move into a wall or off the grid is dropped because it is always
 * identical to 'wait'. Moves into doors are kept (they may succeed when the door is open).
 * Every step() call counts against `budget`; when it runs out the result is 'capped', never a guess.
 */
import { isPermanentlyBlocked } from '../core/ascii';
import { newGame, step, type GameState } from '../core/game';
import { ACTIONS, type Action, type Pos, type Room } from '../core/types';

export type SolveResult =
  | { status: 'solved'; par: number; loops: Action[][]; statesExplored: number }
  /** checkedLoops 0: the exit can't be reached even with every door open. */
  | { status: 'unsolvable'; checkedLoops: number; statesExplored: number }
  | { status: 'capped'; reachedLoop: number; statesExplored: number };

export interface SolveOptions {
  /** Highest loop count to try. Default 6. */
  maxLoops?: number;
  /** Maximum step() calls in total. Default 40,000,000 (about 25 s on an M-series Mac). */
  budget?: number;
}

export const DEFAULT_MAX_LOOPS = 6;
export const DEFAULT_BUDGET = 40_000_000;

const DELTA: Record<Action, Pos> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  wait: { x: 0, y: 0 },
};

interface Node {
  /** Ghost positions in loop order, then the live player. */
  readonly positions: readonly Pos[];
  readonly boxes: readonly Pos[];
  readonly openDoors: readonly boolean[];
  readonly parent: Node | null;
  /** Inputs (one per actor) that led here from the parent. */
  readonly inputs: readonly Action[];
}

type LoopSearch =
  | { kind: 'found'; loops: Action[][]; explored: number }
  | { kind: 'none'; explored: number }
  | { kind: 'capped'; explored: number };

export function solve(room: Room, opts: SolveOptions = {}): SolveResult {
  const maxLoops = opts.maxLoops ?? DEFAULT_MAX_LOOPS;
  const budget = opts.budget ?? DEFAULT_BUDGET;
  if (!exitReachable(room)) return { status: 'unsolvable', checkedLoops: 0, statesExplored: 0 };
  let explored = 0;
  for (let k = 1; k <= maxLoops; k++) {
    const r = searchWithActors(room, k, budget - explored);
    explored += r.explored;
    if (r.kind === 'found')
      return { status: 'solved', par: k, loops: r.loops, statesExplored: explored };
    if (r.kind === 'capped') return { status: 'capped', reachedLoop: k, statesExplored: explored };
  }
  return { status: 'unsolvable', checkedLoops: maxLoops, statesExplored: explored };
}

/** Flood fill from the start treating every door as open. */
function exitReachable(room: Room): boolean {
  const seen = new Set<number>([room.start.y * room.width + room.start.x]);
  const queue: Pos[] = [room.start];
  for (let pos = queue.shift(); pos; pos = queue.shift()) {
    if (pos.x === room.exit.x && pos.y === room.exit.y) return true;
    for (const a of ACTIONS) {
      const to = { x: pos.x + DELTA[a].x, y: pos.y + DELTA[a].y };
      const id = to.y * room.width + to.x;
      if (!isPermanentlyBlocked(room, to) && !seen.has(id)) {
        seen.add(id);
        queue.push(to);
      }
    }
  }
  return false;
}

function searchWithActors(room: Room, k: number, budget: number): LoopSearch {
  const choiceCache = new Map<number, Action[]>();
  const choicesAt = (pos: Pos): Action[] => {
    const id = pos.y * room.width + pos.x;
    let c = choiceCache.get(id);
    if (!c) {
      // 'wait' first so the first solution found keeps ghosts still when they can be.
      c = (['wait', ...ACTIONS.filter((a) => a !== 'wait')] as Action[]).filter((a) => {
        if (a === 'wait') return true;
        const d = DELTA[a];
        return !isPermanentlyBlocked(room, { x: pos.x + d.x, y: pos.y + d.y });
      });
      choiceCache.set(id, c);
    }
    return c;
  };

  const initial = newGame(room);
  const interchangeable = ghostsInterchangeable(room);
  let layer: Node[] = [
    {
      positions: Array<Pos>(k).fill(room.start),
      boxes: initial.boxes,
      openDoors: initial.openDoors,
      parent: null,
      inputs: [],
    },
  ];
  let explored = 0;

  for (let s = 0; s < room.loopLength; s++) {
    const seen = new Set<string>();
    const next: Node[] = [];
    for (const node of layer) {
      const options = node.positions.map(choicesAt);
      const idx = Array<number>(k).fill(0);
      // Odometer over every combination of per-actor inputs, in fixed order (deterministic).
      for (;;) {
        const inputs = idx.map((i, a) => options[a]?.[i] ?? 'wait');
        if (explored >= budget) return { kind: 'capped', explored };
        explored++;
        const after = advance(room, s, node, inputs);
        const child: Node = {
          positions: [...after.ghostPos, after.playerPos],
          boxes: after.boxes,
          openDoors: after.openDoors,
          parent: node,
          inputs,
        };
        if (after.solved) return { kind: 'found', loops: reconstruct(room, child, k), explored };
        const key = stateKey(room, child, interchangeable);
        if (!seen.has(key)) {
          seen.add(key);
          next.push(child);
        }
        let a = k - 1;
        while (a >= 0) {
          const cur = idx[a] ?? 0;
          if (cur + 1 < (options[a]?.length ?? 1)) {
            idx[a] = cur + 1;
            break;
          }
          idx[a] = 0;
          a--;
        }
        if (a < 0) break;
      }
    }
    layer = next;
  }
  return { kind: 'none', explored };
}

/**
 * Ghosts are interchangeable when no actor can affect another through move order: true for
 * walls, plates, doors, one-way tiles and lasers (beams use start-of-step positions, and any actor
 * blocks a beam the same way). Boxes break it: who pushes first matters, and a box cannot be
 * pushed onto an actor. Re-check this for every new element (paradox tiles will break it too).
 */
export function ghostsInterchangeable(room: Room): boolean {
  return room.boxes.length === 0;
}

function stateKey(room: Room, node: Node, interchangeable: boolean): string {
  const ids = node.positions.map((p) => p.y * room.width + p.x);
  const player = ids.pop();
  if (interchangeable) ids.sort((a, b) => a - b);
  // Boxes are identical, so their order never matters.
  const boxes = node.boxes.map((p) => p.y * room.width + p.x).sort((a, b) => a - b);
  let doors = '';
  for (const o of node.openDoors) doors += o ? '1' : '0';
  return `${ids.join(',')}|${player}|${boxes.join(',')}|${doors}`;
}

/** One step through the real core rules, with this step's ghost inputs injected. */
function advance(room: Room, s: number, node: Node, inputs: readonly Action[]): GameState {
  const k = inputs.length;
  const ghosts = inputs.slice(0, k - 1).map((a) => {
    const rec: Action[] = []; // sparse: step() only reads index s
    rec[s] = a;
    return rec;
  });
  const state: GameState = {
    room,
    step: s,
    ghosts,
    current: [],
    ghostPos: node.positions.slice(0, k - 1),
    playerPos: node.positions[k - 1] ?? room.start,
    boxes: node.boxes,
    openDoors: node.openDoors,
    solved: false,
  };
  return step(state, inputs[k - 1] ?? 'wait');
}

/** Per-actor input sequences. Ghost loops are padded with 'wait' to the full loop length. */
function reconstruct(room: Room, end: Node, k: number): Action[][] {
  const perStep: (readonly Action[])[] = [];
  for (let n: Node | null = end; n?.parent; n = n.parent) perStep.unshift(n.inputs);
  return Array.from({ length: k }, (_, a) => {
    const seq = perStep.map((inputs) => inputs[a] ?? 'wait');
    if (a < k - 1) while (seq.length < room.loopLength) seq.push('wait');
    return seq;
  });
}
