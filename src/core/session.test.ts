import { describe, expect, it } from 'vitest';
import { parseRoom } from './room';
import { act, canUndo, newSession, nextLoop, restart, undo, type Session } from './session';
import type { Action } from './types';
import room001 from '../levels/room-001.json';

const room = parseRoom(room001);
const play = (s: Session, actions: Action[]) => actions.reduce(act, s);

describe('session', () => {
  it('undoes steps within the current loop', () => {
    let s = play(newSession(room), ['right', 'down']);
    expect(canUndo(s)).toBe(true);
    s = undo(s);
    expect(s.state.playerPos).toEqual({ x: 2, y: 1 });
    expect(s.state.step).toBe(1);
    s = undo(s);
    expect(s.state).toEqual(newSession(room).state);
    expect(canUndo(s)).toBe(false);
    expect(undo(s)).toBe(s);
  });

  it('does not undo across a loop boundary', () => {
    let s = play(newSession(room), Array<Action>(8).fill('right'));
    expect(canUndo(s)).toBe(true); // last step of the loop can still be undone
    s = nextLoop(s);
    expect(s.state.ghosts).toHaveLength(1);
    expect(canUndo(s)).toBe(false);
  });

  it('nextLoop does nothing mid-loop', () => {
    const s = act(newSession(room), 'right');
    expect(nextLoop(s)).toBe(s);
  });

  it('ignores input and undo once solved, restart clears everything', () => {
    let s = play(newSession(room), Array<Action>(8).fill('right'));
    s = play(nextLoop(s), ['right', 'right', 'down', 'down', 'down']);
    expect(s.state.solved).toBe(true);
    expect(act(s, 'up')).toBe(s);
    expect(undo(s)).toBe(s);
    s = restart(s);
    expect(s.state.ghosts).toHaveLength(0);
    expect(s.history).toHaveLength(0);
  });

  it('can start with preset ghosts that restart keeps', () => {
    const preset: Action[][] = [['right', 'right', 'right']];
    let s = newSession(room, preset);
    expect(s.state.ghosts).toHaveLength(1);
    s = play(s, ['down', 'right', 'right', 'down', 'down']);
    expect(s.state.solved).toBe(true);
    expect(restart(s).state.ghosts).toEqual(preset);
  });
});
