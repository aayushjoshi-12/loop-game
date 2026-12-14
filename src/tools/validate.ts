// Checks every room file in src/levels with the core parser. Full schema checks grow in milestone 3.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRoom, type RoomJson } from '../core';

const levelsDir = fileURLToPath(new URL('../levels/', import.meta.url));
const files = readdirSync(levelsDir).filter((f) => f.endsWith('.json'));
let failed = 0;
for (const file of files) {
  try {
    const room = parseRoom(JSON.parse(readFileSync(join(levelsDir, file), 'utf8')) as RoomJson);
    console.log(`ok   ${file}  ${room.width}x${room.height}  L=${room.loopLength}`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${file}  ${err instanceof Error ? err.message : String(err)}`);
  }
}
console.log(`${files.length - failed}/${files.length} rooms valid`);
process.exit(failed ? 1 : 0);
