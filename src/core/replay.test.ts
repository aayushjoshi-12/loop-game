import { describe, expect, it } from 'vitest';
import { act, newSession, nextLoop } from './session';
import { parseRoom } from './room';
import { hintTrack, replaySegments, traceLoop } from './replay';
import type { Action } from './types';
import room001 from '../levels/room-001.json';

const room = parseRoom(room001);
const loop1: Action[] = ['right', 'right', 'right', 'wait', 'wait', 'wait', 'wait', 'wait'];
const final: Action[] = ['down', 'right', 'right', 'down', 'down'];

describe('replay', () => {
  it('re-simulates the final loop to the same solved state the player reached', () => {
    let s = loop1.reduce(act, newSession(room));
    s = final.reduce(act, nextLoop(s));
    const [trace] = replaySegments(room, s.state.ghosts, s.state.current, 'all');
    expect(trace).toHaveLength(final.length + 1);
    expect(trace?.[trace.length - 1]).toEqual(s.state);
  });

  it('fail-then-fix shows loop 1 alone (not solved) then the solving loop', () => {
    const segs = replaySegments(room, [loop1], final, 'failThenFix');
    expect(segs).toHaveLength(2);
    expect(segs[0]).toHaveLength(9);
    expect(segs[0]?.[8]?.solved).toBe(false);
    expect(segs[0]?.[8]?.ghostPos).toEqual([]);
    expect(segs[1]?.[segs[1].length - 1]?.solved).toBe(true);
  });

  it('falls back to one segment when there was only one loop', () => {
    expect(replaySegments(room, [], ['right'], 'failThenFix')).toHaveLength(1);
  });

  it('stops tracing at the solve', () => {
    expect(traceLoop(room, [loop1], [...final, 'up', 'up'])).toHaveLength(6);
  });

  it('hint track follows each solution loop in the solved world', () => {
    const withSol = parseRoom({ ...room001, solution: ['RRRWWWWW', 'DRRDD'] });
    const first = hintTrack(withSol, 0);
    expect(first?.slice(0, 4)).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 4, y: 1 },
    ]);
    expect(first).toHaveLength(9);
    expect(hintTrack(withSol, 1)?.[5]).toEqual(withSol.exit);
    expect(hintTrack(withSol, 2)).toBeUndefined();
    expect(hintTrack(parseRoom({ ...room001, solution: [] }), 0)).toBeUndefined();
  });
});
