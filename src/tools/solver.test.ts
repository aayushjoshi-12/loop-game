import { describe, expect, it } from 'vitest';
import { loopsUsed, playLoops } from '../core/game';
import { parseRoom } from '../core/room';
import room001 from '../levels/room-001.json';
import { solve } from './solver';

const room = (grid: string[], loopLength = 8) => parseRoom({ id: 't', loopLength, grid });

describe('solve', () => {
  it('finds par 2 for room-001 with a replayable solution', () => {
    const r = parseRoom(room001);
    const res = solve(r);
    expect(res.status).toBe('solved');
    if (res.status !== 'solved') return;
    expect(res.par).toBe(2);
    expect(res.loops).toHaveLength(2);
    const end = playLoops(r, res.loops);
    expect(end.solved).toBe(true);
    expect(loopsUsed(end)).toBe(2);
  });

  it('finds par 1 when the exit is reachable alone', () => {
    const res = solve(room(['######', '#S...#', '#....#', '#...E#', '#....#', '######']));
    expect(res).toMatchObject({ status: 'solved', par: 1 });
  });

  it('reports unsolvable at once when the exit is walled off', () => {
    const res = solve(room(['######', '#S...#', '#....#', '#####.', '#E...#', '######']));
    expect(res).toMatchObject({ status: 'unsolvable', checkedLoops: 0, statesExplored: 0 });
  });

  it('reports unsolvable within maxLoops when more loops are needed', () => {
    const r = room(['#######', '#a.S.a#', '#.....#', '###A###', '#..E..#', '#######']);
    expect(solve(r, { maxLoops: 2 })).toMatchObject({ status: 'unsolvable', checkedLoops: 2 });
  });

  it('finds par 3 when a door needs two plates held at once', () => {
    const r = room(['#######', '#a.S.a#', '#.....#', '###A###', '#..E..#', '#######']);
    const res = solve(r);
    expect(res).toMatchObject({ status: 'solved', par: 3 });
    if (res.status !== 'solved') return;
    const end = playLoops(r, res.loops);
    expect(end.solved).toBe(true);
    expect(loopsUsed(end)).toBe(3);
  });

  it('reports capped instead of guessing when the budget runs out', () => {
    expect(solve(parseRoom(room001), { budget: 50 })).toMatchObject({
      status: 'capped',
      reachedLoop: 1,
      statesExplored: 50,
    });
  });

  it('is deterministic', () => {
    expect(solve(parseRoom(room001))).toEqual(solve(parseRoom(room001)));
  });
});
