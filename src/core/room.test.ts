import { describe, expect, it } from 'vitest';
import { parseRoom, RoomError, solutionStrings } from './room';
import room001 from '../levels/room-001.json';

const grid = ['######', '#S.a.#', '#....#', '##A###', '#..E.#', '######'];
const parse = (over: Partial<{ grid: string[]; loopLength: number; par: number }>) =>
  parseRoom({ id: 't', loopLength: 8, grid, ...over });

describe('parseRoom', () => {
  it('parses tiles, links and defaults', () => {
    const room = parse({});
    expect(room.width).toBe(6);
    expect(room.height).toBe(6);
    expect(room.start).toEqual({ x: 1, y: 1 });
    expect(room.exit).toEqual({ x: 3, y: 4 });
    expect(room.plates).toEqual([{ pos: { x: 3, y: 1 }, link: 'a' }]);
    expect(room.doors).toEqual([{ pos: { x: 2, y: 3 }, link: 'a' }]);
    expect(room.walls).toHaveLength(36 - 13); // 13 non-wall tiles
    expect(room.name).toBe('t');
    expect(room.par).toBeUndefined();
  });

  it('parses a stored solution and encodes one', () => {
    const room = parseRoom({ id: 't', loopLength: 8, grid, solution: ['RRW', 'DRD'] });
    expect(room.solution).toEqual([
      ['right', 'right', 'wait'],
      ['down', 'right', 'down'],
    ]);
    expect(solutionStrings(room.solution ?? [])).toEqual(['RRW', 'DRD']);
    expect(() => parseRoom({ id: 't', loopLength: 8, grid, solution: ['RX'] })).toThrow(
      /bad move 'X'/,
    );
  });

  it('parses the shipped room-001', () => {
    expect(parseRoom(room001).id).toBe('room-001');
  });

  it.each([
    ['too small', { grid: ['#####', '#S.E#', '#####'] }, /must be 6x6/],
    ['ragged rows', { grid: [...grid.slice(0, 5), '#####'] }, /same length/],
    ['loop too short', { loopLength: 7 }, /loopLength 7/],
    ['loop too long', { loopLength: 31 }, /loopLength 31/],
    ['bad par', { par: 0 }, /par 0/],
    [
      'two starts',
      { grid: grid.map((r) => r.replace('.E', 'SE')) },
      /exactly one start S, found 2/,
    ],
    ['no exit', { grid: grid.map((r) => r.replace('E', '.')) }, /exactly one exit E, found 0/],
    [
      'door without plate',
      { grid: grid.map((r) => r.replace('a', '.')) },
      /door A .* has no plate a/,
    ],
    [
      'plate without door',
      { grid: grid.map((r) => r.replace('A', '#')) },
      /plate a .* has no door A/,
    ],
    ['unknown tile', { grid: grid.map((r) => r.replace('#S', '#?')) }, /unknown tile '\?'/],
  ])('rejects %s', (_name, over, message) => {
    expect(() => parse(over)).toThrow(RoomError);
    expect(() => parse(over)).toThrow(message);
  });
});
