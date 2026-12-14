import { describe, expect, it } from 'vitest';
import {
  activePlates,
  endLoop,
  isLoopOver,
  loopsUsed,
  newGame,
  playLoops,
  step,
  type GameState,
} from './game';
import { parseRoom } from './room';
import { ACTIONS, type Action } from './types';
import room001 from '../levels/room-001.json';

// S(1,1)  plate a(3,1)  door A(2,3)  exit E(3,4)
const doorRoom = parseRoom({
  id: 'door',
  loopLength: 8,
  grid: ['######', '#S.a.#', '#....#', '##A###', '#..E.#', '######'],
});

const run = (state: GameState, actions: readonly Action[]) => actions.reduce(step, state);

describe('moving', () => {
  it('moves one tile per action and records the input', () => {
    const s = run(newGame(doorRoom), ['right', 'down', 'wait']);
    expect(s.playerPos).toEqual({ x: 2, y: 2 });
    expect(s.step).toBe(3);
    expect(s.current).toEqual(['right', 'down', 'wait']);
  });

  it('walls block movement', () => {
    const s = run(newGame(doorRoom), ['up', 'left']);
    expect(s.playerPos).toEqual({ x: 1, y: 1 });
    expect(s.step).toBe(2);
  });

  it('the grid edge blocks movement', () => {
    const open = parseRoom({
      id: 'open',
      loopLength: 8,
      grid: ['S.....', '......', '......', '......', '......', '.....E'],
    });
    expect(run(newGame(open), ['up', 'left']).playerPos).toEqual({ x: 0, y: 0 });
  });
});

describe('plates and doors', () => {
  it('a closed door blocks movement', () => {
    const s = run(newGame(doorRoom), ['down', 'right', 'down']);
    expect(s.playerPos).toEqual({ x: 2, y: 2 });
    expect(s.openDoors).toEqual([false]);
  });

  it('a plate opens its door only while occupied', () => {
    let s = run(newGame(doorRoom), ['right', 'right']);
    expect(s.playerPos).toEqual({ x: 3, y: 1 });
    expect(s.openDoors).toEqual([true]);
    s = step(s, 'wait');
    expect(s.openDoors).toEqual([true]);
    s = step(s, 'right');
    expect(s.openDoors).toEqual([false]);
  });

  it('a door cannot close on an occupied tile', () => {
    // Loop 1: stand on the plate during steps 2-4, step off at step 5.
    const loop1: Action[] = ['right', 'right', 'wait', 'wait', 'left', 'wait', 'wait', 'wait'];
    let s = endLoop(playLoops(doorRoom, [loop1]));
    // Loop 2: walk into the doorway while the ghost holds the plate, then stay there.
    s = run(s, ['down', 'right', 'down', 'wait']);
    expect(s.playerPos).toEqual({ x: 2, y: 3 });
    expect(s.openDoors).toEqual([true]);
    s = step(s, 'wait'); // ghost leaves the plate, but the player is in the doorway
    expect(s.ghostPos[0]).toEqual({ x: 2, y: 1 });
    expect(s.openDoors).toEqual([true]);
    s = step(s, 'down'); // player leaves the doorway: now it closes
    expect(s.playerPos).toEqual({ x: 2, y: 4 });
    expect(s.openDoors).toEqual([false]);
  });

  it('reports which plates are active', () => {
    const s = run(newGame(doorRoom), ['right', 'right']);
    expect(activePlates(s)).toEqual([true]);
    expect(activePlates(step(s, 'down'))).toEqual([false]);
  });

  it('a door with several plates opens only when all are active', () => {
    const two = parseRoom({
      id: 'two',
      loopLength: 8,
      grid: ['######', '#Sa.a#', '#....#', '##A###', '#..E.#', '######'],
    });
    let s = step(newGame(two), 'right');
    expect(s.openDoors).toEqual([false]);
    s = endLoop(playLoops(two, [['right', 'right', 'right']]));
    s = step(s, 'right');
    expect(s.openDoors).toEqual([false]); // ghost at (3,1), player on one plate
    s = run(s, ['wait', 'wait']); // ghost reaches the second plate at step 3
    expect(s.openDoors).toEqual([true]);
  });
});

describe('loops and ghosts', () => {
  it('ends a loop after loopLength steps and turns the attempt into a ghost', () => {
    let s = run(newGame(doorRoom), Array<Action>(7).fill('right'));
    expect(isLoopOver(s)).toBe(false);
    s = step(s, 'down');
    expect(isLoopOver(s)).toBe(true);
    expect(step(s, 'down')).toBe(s); // no steps past the loop end
    s = endLoop(s);
    expect(s.step).toBe(0);
    expect(loopsUsed(s)).toBe(2);
    expect(s.ghosts).toEqual([[...Array<Action>(7).fill('right'), 'down']]);
    expect(s.ghostPos).toEqual([doorRoom.start]);
    expect(s.playerPos).toEqual(doorRoom.start);
    expect(s.openDoors).toEqual([false]);
  });

  it('endLoop does nothing mid-loop', () => {
    const s = step(newGame(doorRoom), 'right');
    expect(endLoop(s)).toBe(s);
  });

  it('a ghost replays its recorded inputs in sync with the live player', () => {
    const loop1: Action[] = ['down', 'right', 'right', 'up'];
    let s = endLoop(playLoops(doorRoom, [loop1]));
    const seen = [];
    for (let i = 0; i < 4; i++) {
      s = step(s, 'wait');
      seen.push(s.ghostPos[0]);
    }
    expect(seen).toEqual([
      { x: 1, y: 2 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 1 },
    ]);
    expect(s.openDoors).toEqual([true]); // the ghost now stands on the plate
    expect(s.playerPos).toEqual(doorRoom.start);
  });

  it('a blocked ghost stays put, then continues with its next recorded action', () => {
    // Loop 1 is recorded alone, so its third input (down into the closed door) is blocked too.
    const loop1: Action[] = ['down', 'right', 'down', 'right'];
    let s = endLoop(playLoops(doorRoom, [loop1]));
    // Loop 2: the live player reaches the plate after step 3, so the door opens only after step 3.
    s = run(s, ['wait', 'right']);
    expect(s.ghostPos[0]).toEqual({ x: 2, y: 2 });
    s = step(s, 'right');
    expect(s.ghostPos[0]).toEqual({ x: 2, y: 2 }); // blocked: door still closed during this step
    expect(s.openDoors).toEqual([true]);
    s = step(s, 'wait');
    expect(s.ghostPos[0]).toEqual({ x: 3, y: 2 }); // next input is 'right', not a retry of 'down'
  });
});

describe('solving', () => {
  const room = parseRoom(room001);
  const holdPlate: Action[] = ['right', 'right', 'right'];
  const walkOut: Action[] = ['right', 'right', 'down', 'down', 'down'];

  it('solves room-001 in two loops: one ghost holds the plate, the player walks out', () => {
    const s = playLoops(room, [holdPlate, walkOut]);
    expect(s.solved).toBe(true);
    expect(loopsUsed(s)).toBe(2);
    expect(s.playerPos).toEqual(room.exit);
    expect(s.step).toBe(5);
    expect(step(s, 'up')).toBe(s); // solved rooms ignore input
  });

  it('room-001 cannot be solved in one loop (exhaustive search)', () => {
    let frontier = [newGame(room)];
    const seen = new Set<string>();
    for (let depth = 0; depth < room.loopLength; depth++) {
      const next: GameState[] = [];
      for (const state of frontier) {
        for (const a of ACTIONS) {
          const s = step(state, a);
          expect(s.solved).toBe(false);
          const key = `${s.step}|${s.playerPos.x},${s.playerPos.y}|${s.openDoors.join()}`;
          if (!seen.has(key)) {
            seen.add(key);
            next.push(s);
          }
        }
      }
      frontier = next;
    }
    expect(frontier.length).toBeGreaterThan(0);
  });

  it('is deterministic: the same inputs give the same state', () => {
    expect(playLoops(room, [holdPlate, walkOut])).toEqual(playLoops(room, [holdPlate, walkOut]));
  });
});
