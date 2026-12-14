import { endLoop, isLoopOver, newGame, step, type GameState } from './game';
import type { Action, Room } from './types';

/**
 * A play session: the current state plus undo history for the current loop.
 * Undo never crosses a loop boundary. Pure: every function returns a new Session.
 */
export interface Session {
  readonly state: GameState;
  /** States earlier in the current loop, oldest first. */
  readonly history: readonly GameState[];
}

export function newSession(room: Room): Session {
  return { state: newGame(room), history: [] };
}

/** Apply one action. Returns the same session if the action had no effect (solved, loop over). */
export function act(session: Session, action: Action): Session {
  const next = step(session.state, action);
  if (next === session.state) return session;
  return { state: next, history: [...session.history, session.state] };
}

/** Turn a finished loop into a ghost and start the next loop. Clears undo history. */
export function nextLoop(session: Session): Session {
  if (!isLoopOver(session.state)) return session;
  return { state: endLoop(session.state), history: [] };
}

export function canUndo(session: Session): boolean {
  return session.history.length > 0 && !session.state.solved;
}

/** Undo the last step within the current loop. */
export function undo(session: Session): Session {
  const prev = session.history[session.history.length - 1];
  if (!prev || session.state.solved) return session;
  return { state: prev, history: session.history.slice(0, -1) };
}

/** Restart the room from loop 1 with no ghosts. */
export function restart(session: Session): Session {
  return newSession(session.state.room);
}
