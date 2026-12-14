// npm run validate: checks every room file under src/levels (subfolders included).
// Fails on parse errors, an id that doesn't match the file name, or duplicate ids.
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRoom } from '../core/room';
import type { RoomJson } from '../core/types';

const levelsDir = fileURLToPath(new URL('../levels/', import.meta.url));
const files = readdirSync(levelsDir, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.json'))
  .sort();

const ids = new Map<string, string>();
let failed = 0;
const fail = (file: string, msg: string) => {
  failed++;
  console.error(`FAIL ${file}  ${msg}`);
};

for (const file of files) {
  let json: RoomJson;
  try {
    json = JSON.parse(readFileSync(join(levelsDir, file), 'utf8')) as RoomJson;
  } catch (err) {
    fail(file, `not valid JSON: ${err instanceof Error ? err.message : String(err)}`);
    continue;
  }
  try {
    const room = parseRoom(json);
    const expected = basename(file, '.json');
    if (room.id !== expected) {
      fail(file, `id "${room.id}" must match the file name "${expected}"`);
      continue;
    }
    const other = ids.get(room.id);
    if (other) {
      fail(file, `duplicate id "${room.id}" (also in ${other})`);
      continue;
    }
    ids.set(room.id, file);
    const par = room.par === undefined ? 'par ?' : `par ${room.par}`;
    console.log(`ok   ${file}  ${room.width}x${room.height}  L=${room.loopLength}  ${par}`);
  } catch (err) {
    fail(file, err instanceof Error ? err.message : String(err));
  }
}

console.log(`${files.length - failed}/${files.length} rooms valid`);
process.exit(failed ? 1 : 0);
