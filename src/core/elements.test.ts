import { describe, expect, it } from 'vitest';
import { endLoop, litTiles, newGame, playLoops, step, type GameState } from './game';
import { parseRoom } from './room';
import type { Action, RoomJson } from './types';

const room = (grid: string[], extra: Partial<RoomJson> = {}) =>
  parseRoom({ id: 't', loopLength: 10, grid, ...extra });
const run = (s: GameState, actions: readonly Action[]) => actions.reduce(step, s);
const at = (x: number, y: number) => ({ x, y });

describe('boxes', () => {
  //          0123456
  const open = ['#######', '#S*...#', '#.....#', '#.....#', '#....E#', '#######'];

  it('are pushed by moving into them', () => {
    const s = step(newGame(room(open)), 'right');
    expect(s.playerPos).toEqual(at(2, 1));
    expect(s.boxes).toEqual([at(3, 1)]);
  });

  it('do not move into walls, other boxes or closed doors, and block the pusher', () => {
    const wall = run(
      newGame(
        room(
          ['#######', '#..S*#', '#.....#', '#.....#', '#....E#', '#######'].map((r) =>
            r.padEnd(7, '#'),
          ),
        ),
      ),
      ['right'],
    );
    expect(wall.playerPos).toEqual(at(3, 1));
    expect(wall.boxes).toEqual([at(4, 1)]);
    const two = step(
      newGame(room(['#######', '#S**..#', '#.....#', '#.....#', '#....E#', '#######'])),
      'right',
    );
    expect(two.playerPos).toEqual(at(1, 1));
    const door = step(
      newGame(room(['#######', '#S*A..#', '#.....#', '#..a..#', '#....E#', '#######'])),
      'right',
    );
    expect(door.playerPos).toEqual(at(1, 1));
  });

  it('cannot be pushed onto an actor', () => {
    // Loop 1: walk to (3,2), wait. Loop 2: the ghost stands below-right; push the box down onto it.
    const r = room(['#######', '#S....#', '#..*..#', '#.....#', '#....E#', '#######']);
    let s = endLoop(playLoops(r, [['down', 'down', 'right', 'right']]));
    expect(s.boxes).toEqual([at(3, 2)]);
    s = run(s, ['right', 'right', 'wait', 'wait']); // ghost now at (3,3), player at (3,1)
    expect(s.ghostPos[0]).toEqual(at(3, 3));
    s = step(s, 'down');
    expect(s.playerPos).toEqual(at(3, 1));
    expect(s.boxes).toEqual([at(3, 2)]);
  });

  it('press plates and keep doors from closing on them', () => {
    const r = room(['#######', '#S*a..#', '#.....#', '#..A..#', '#..E..#', '#######']);
    let s = step(newGame(r), 'right');
    expect(s.boxes).toEqual([at(3, 1)]);
    expect(s.openDoors).toEqual([true]);
    s = run(s, ['right', 'down']); // box pushed off the plate, then the player steps off too
    expect(s.boxes).toEqual([at(4, 1)]);
    expect(s.openDoors).toEqual([false]);
  });

  it('a door cannot close on a box', () => {
    // Box pushed down into the open doorway while a ghost holds the plate, then the ghost leaves.
    const r = room(['#######', '#Sa...#', '#.*...#', '#.A...#', '#....E#', '#######']);
    let s = endLoop(playLoops(r, [['right', 'wait', 'wait', 'left']]));
    s = run(s, ['wait', 'right', 'down']); // player to (2,1), then pushes the box into the doorway
    expect(s.boxes).toEqual([at(2, 3)]);
    s = step(s, 'wait'); // ghost leaves the plate at step 4
    expect(s.ghostPos[0]).toEqual(at(1, 1));
    expect(s.openDoors).toEqual([true]);
  });

  it('turn order: a ghost pushes first, then the player pushes the same box', () => {
    const r = room(
      ['########', '#S*....#', '#......#', '#......#', '#.....E#', '########'].map((x) =>
        x.slice(0, 7),
      ),
    );
    let s = endLoop(playLoops(r, [['right']]));
    expect(s.boxes).toEqual([at(2, 1)]);
    s = step(s, 'right'); // ghost pushes box to (3,1) and stands at (2,1); player follows to (2,1)
    expect(s.ghostPos[0]).toEqual(at(2, 1));
    expect(s.playerPos).toEqual(at(2, 1));
    expect(s.boxes).toEqual([at(3, 1)]);
  });
});

describe('one-way tiles', () => {
  const r = room(['#######', '#S>..E#', '#.....#', '#.....#', '#.....#', '#######']);

  it('can be entered only in their direction', () => {
    expect(step(newGame(r), 'right').playerPos).toEqual(at(2, 1));
    const fromRight = run(newGame(r), ['down', 'right', 'right', 'up', 'left']);
    expect(fromRight.playerPos).toEqual(at(3, 1));
    const fromBelow = run(newGame(r), ['down', 'right', 'up']);
    expect(fromBelow.playerPos).toEqual(at(2, 2));
  });

  it('cannot be left against their direction', () => {
    const s = run(newGame(r), ['right', 'left']);
    expect(s.playerPos).toEqual(at(2, 1));
    expect(run(newGame(r), ['right', 'down']).playerPos).toEqual(at(2, 2));
  });

  it('apply to pushed boxes too', () => {
    const rb = room(['#######', '#S*<..#', '#.....#', '#.....#', '#....E#', '#######']);
    const s = step(newGame(rb), 'right');
    expect(s.playerPos).toEqual(at(1, 1));
    expect(s.boxes).toEqual([at(2, 1)]);
  });
});

describe('lasers', () => {
  // Emitter on the left wall at (0,2) fires right along row 2.
  const grid = ['#######', '#S....#', '#.....#', '#.....#', '#....E#', '#######'];
  const r = room(grid, { lasers: [{ x: 0, y: 2, dir: 'right' }] });

  it('light the row and block actors from entering it', () => {
    const s = newGame(r);
    expect([...litTiles(s)].sort((a, b) => a - b)).toEqual([15, 16, 17, 18, 19]);
    expect(step(s, 'down').playerPos).toEqual(at(1, 1));
  });

  it('are stopped by a box, which may be pushed into the beam', () => {
    const rb = room(['#######', '#S....#', '#.*...#', '#.....#', '#....E#', '#######'], {
      lasers: [{ x: 0, y: 3, dir: 'right' }],
    });
    let s = run(newGame(rb), ['right']);
    expect(litTiles(s).has(3 * 7 + 2)).toBe(true);
    s = step(s, 'down'); // push the box down into the beam
    expect(s.boxes).toEqual([at(2, 3)]);
    const lit = litTiles(s);
    expect(lit.has(3 * 7 + 1)).toBe(true);
    expect(lit.has(3 * 7 + 3)).toBe(false);
  });

  it('are blocked beyond an actor standing in their path', () => {
    // The beam is blocked by a closed door; a ghost walks into the path while it is dark.
    const rd = room(['#######', '#S.a..#', '#.....#', '#A....#', '#....E#', '#######'], {
      lasers: [{ x: 1, y: 0, dir: 'down' }],
    });
    // Emitter at (1,0) fires down column 1. The player starts at (1,1) and blocks the beam.
    const s = newGame(rd);
    expect(litTiles(s).size).toBe(0);
    const moved = step(s, 'right'); // player leaves (1,1); beam now lights (1,1),(1,2) up to the door
    expect([...litTiles(moved)].sort((a, b) => a - b)).toEqual([8, 15]);
  });

  it('are stopped by closed doors and pass open ones', () => {
    const rd = room(['#######', '#S.a..#', '#.....#', '#..A..#', '#....E#', '#######'], {
      lasers: [{ x: 3, y: 5, dir: 'up' }],
    });
    const closed = newGame(rd);
    expect([...litTiles(closed)]).toEqual([4 * 7 + 3]);
    const open = run(closed, ['right', 'right']);
    expect(open.openDoors).toEqual([true]);
    expect(litTiles(open).has(3 * 7 + 3)).toBe(true);
    expect(litTiles(open).has(2 * 7 + 3)).toBe(true);
    expect(litTiles(open).has(1 * 7 + 3)).toBe(false); // player on the plate blocks it
  });
});

describe('room parsing for new elements', () => {
  it('reads boxes, one-ways and lasers', () => {
    const r = room(['#######', '#S*>v<#', '#..^..#', '#.....#', '#....E#', '#######'], {
      lasers: [{ x: 0, y: 3, dir: 'right' }],
    });
    expect(r.boxes).toEqual([at(2, 1)]);
    expect(r.oneWays.map((o) => o.dir)).toEqual(['right', 'down', 'left', 'up']);
    expect(r.lasers).toEqual([{ pos: at(0, 3), dir: 'right' }]);
  });

  it('rejects lasers off walls and link letters past h', () => {
    expect(() =>
      room(['#######', '#S....#', '#.....#', '#.....#', '#....E#', '#######'], {
        lasers: [{ x: 2, y: 2, dir: 'up' }],
      }),
    ).toThrow(/must sit on a wall/);
    expect(() => room(['#######', '#Si...#', '#.....#', '#..I..#', '#....E#', '#######'])).toThrow(
      /unknown tile 'i'/,
    );
  });
});
