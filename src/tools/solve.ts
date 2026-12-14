// npm run solve -- src/levels/<file>.json [--write] [--max-loops N] [--budget N]
// Proves a room solvable, prints its par and the solution as ASCII frames.
// --write stores par and the solution (used by the hint ghost).
import { readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';
import { roomToAscii } from '../core/ascii';
import { endLoop, loopsUsed, newGame, playLoops, step, type GameState } from '../core/game';
import { parseRoom, solutionStrings } from '../core/room';
import type { Action, Room, RoomJson } from '../core/types';
import { solve } from './solver';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
const flag = (name: string) => {
  const i = args.indexOf(name);
  const v = i >= 0 ? Number(args[i + 1]) : NaN;
  return Number.isFinite(v) ? v : undefined;
};
if (!file) {
  console.error(
    'usage: npm run solve -- src/levels/<file>.json [--write] [--max-loops N] [--budget N]',
  );
  process.exit(2);
}

const json = JSON.parse(readFileSync(file, 'utf8')) as RoomJson;
const room = parseRoom(json);
console.log(`${room.id} "${room.name}"  ${room.width}x${room.height}  L=${room.loopLength}`);
console.log(roomToAscii(room).join('\n'));
console.log();

const maxLoops = flag('--max-loops');
const budget = flag('--budget');
const t0 = performance.now();
const res = solve(room, {
  ...(maxLoops !== undefined ? { maxLoops } : {}),
  ...(budget !== undefined ? { budget } : {}),
});
const ms = Math.round(performance.now() - t0);

if (res.status === 'capped') {
  console.log(
    `CAPPED: search budget ran out while trying ${res.reachedLoop} loops ` +
      `(${res.statesExplored} states, ${ms} ms). Par is unknown, not guessed.`,
  );
  process.exit(1);
}
if (res.status === 'unsolvable') {
  console.log(
    `UNSOLVABLE within ${res.checkedLoops} loops (${res.statesExplored} states, ${ms} ms).`,
  );
  process.exit(1);
}

console.log(`SOLVED: par ${res.par}  (${res.statesExplored} states, ${ms} ms)`);
if (json.par !== undefined && json.par !== res.par) {
  console.log(`WARNING: file says par ${json.par}, solver says ${res.par}`);
}
const check = playLoops(room, res.loops);
if (!check.solved || loopsUsed(check) !== res.par) {
  console.error('BUG: solver solution does not replay through the core rules');
  process.exit(3);
}
printSolution(room, res.loops);

if (args.includes('--write')) {
  // par and solution are dropped from `others` on purpose: they are rewritten below.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, name, loopLength, grid, par: _old, solution: _oldSolution, ...others } = json;
  const out = {
    id,
    ...(name !== undefined ? { name } : {}),
    loopLength,
    par: res.par,
    grid,
    ...others,
    solution: solutionStrings(res.loops),
  };
  const config = (await resolveConfig(file)) ?? {};
  writeFileSync(file, await format(JSON.stringify(out), { ...config, parser: 'json' }));
  console.log(`wrote par ${res.par} and solution to ${file}`);
}

function printSolution(r: Room, loops: Action[][]): void {
  let state: GameState = newGame(r);
  loops.forEach((inputs, li) => {
    if (li > 0) {
      // Earlier loops run the full loop length before the reset.
      while (state.step < r.loopLength) state = step(state, 'wait');
      state = endLoop(state);
    }
    console.log(
      `\nLoop ${li + 1}${li === loops.length - 1 ? ' (final)' : ''}: ${inputs.join(' ')}`,
    );
    const frames: { label: string; rows: string[] }[] = [
      { label: 'start', rows: roomToAscii(r, state) },
    ];
    for (const a of inputs) {
      if (state.solved || state.step >= r.loopLength) break;
      state = step(state, a);
      frames.push({ label: `${state.step} ${a}`, rows: roomToAscii(r, state) });
    }
    printFrames(frames, r.width);
  });
}

function printFrames(frames: { label: string; rows: string[] }[], width: number): void {
  const colWidth = Math.max(width, 8) + 2;
  for (let i = 0; i < frames.length; i += 6) {
    const chunk = frames.slice(i, i + 6);
    console.log(chunk.map((f) => f.label.padEnd(colWidth)).join(''));
    const height = chunk[0]?.rows.length ?? 0;
    for (let y = 0; y < height; y++) {
      console.log(chunk.map((f) => (f.rows[y] ?? '').padEnd(colWidth)).join(''));
    }
    console.log();
  }
}
