import { describe, expect, it } from 'vitest';
import { parseRoom, playLoops } from '../core';
import { ghostsInterchangeable, solve } from './solver';

describe('solver with boxes, one-ways and lasers', () => {
  it('pushes a box onto a plate to solve in one loop', () => {
    const room = parseRoom({
      id: 'box',
      loopLength: 10,
      grid: ['#######', '#S*.a.#', '#.....#', '###A###', '#..E..#', '#######'],
    });
    expect(ghostsInterchangeable(room)).toBe(false);
    const r = solve(room);
    expect(r.status).toBe('solved');
    if (r.status !== 'solved') return;
    expect(r.par).toBe(1);
    expect(playLoops(room, r.loops).solved).toBe(true);
  });

  it('cannot cross a laser alone, but can after pushing a box into the beam', () => {
    const grid = ['#######', '#S....#', '#.....#', '#.....#', '#....E#', '#######'];
    const lasers = [{ x: 0, y: 3, dir: 'right' as const }];
    expect(
      solve(parseRoom({ id: 'l1', loopLength: 10, grid, lasers }), { maxLoops: 3 }).status,
    ).toBe('unsolvable');
    const withBox = grid.map((r, y) => (y === 2 ? '#.*...#' : r));
    const r = solve(parseRoom({ id: 'l2', loopLength: 10, grid: withBox, lasers }));
    expect(r.status).toBe('solved');
    if (r.status === 'solved') expect(r.par).toBe(1);
  });

  it('respects one-way tiles', () => {
    const room = parseRoom({
      id: 'oneway',
      loopLength: 8,
      grid: ['#######', '#E>S..#', '#######', '#.....#', '#.....#', '#######'],
    });
    expect(solve(room, { maxLoops: 2 }).status).toBe('unsolvable');
  });
});
