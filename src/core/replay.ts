import { startLoop, step, type GameState } from './game';
import type { Action, Room } from './types';

/** States of one loop: [0] is the loop start, [k] is the state after step k. */
export type LoopTrace = readonly GameState[];

export type ReplayMode = 'all' | 'failThenFix';

/** Re-run one loop from recorded inputs with the given ghosts. Stops early on a solve. */
export function traceLoop(
  room: Room,
  ghosts: readonly (readonly Action[])[],
  live: readonly Action[],
): LoopTrace {
  let s = startLoop(room, ghosts);
  const states = [s];
  for (let i = 0; i < room.loopLength && !s.solved; i++) {
    s = step(s, live[i] ?? 'wait');
    states.push(s);
  }
  return states;
}

/**
 * Segments for a replay video, re-simulated from inputs (never from recorded positions).
 * - 'all': the final loop with every ghost.
 * - 'failThenFix': loop 1 alone (it fails), then the final loop with every ghost.
 */
export function replaySegments(
  room: Room,
  ghosts: readonly (readonly Action[])[],
  final: readonly Action[],
  mode: ReplayMode,
): LoopTrace[] {
  const fix = traceLoop(room, ghosts, final);
  const first = ghosts[0];
  if (mode === 'all' || !first) return [fix];
  return [traceLoop(room, [], first), fix];
}
