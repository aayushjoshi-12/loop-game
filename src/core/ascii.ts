import { litTiles, samePos, type GameState } from './game';
import type { Pos, Room } from './types';

/**
 * Draw a room as ASCII, one string per row. `#` wall, `.` floor, `S` start, `E` exit, `a` plate,
 * `A` closed door, `+` open door, `*` box, `> < ^ v` one-way, `=` laser emitter, `~` lit tile. With a state: ghosts are digits 1-9 (`&` past 9), the live player
 * is `@`. When actors share a tile the live player wins, then the newest ghost.
 */
export function roomToAscii(room: Room, state?: GameState): string[] {
  const rows: string[][] = [];
  for (let y = 0; y < room.height; y++) rows.push(Array<string>(room.width).fill('.'));
  const put = (pos: Pos, ch: string) => {
    const row = rows[pos.y];
    if (row) row[pos.x] = ch;
  };
  for (const w of room.walls) put(w, '#');
  put(room.start, 'S');
  put(room.exit, 'E');
  for (const p of room.plates) put(p.pos, p.link);
  room.doors.forEach((d, i) => put(d.pos, state?.openDoors[i] ? '+' : d.link.toUpperCase()));
  const arrows = { right: '>', left: '<', up: '^', down: 'v' } as const;
  for (const o of room.oneWays) put(o.pos, arrows[o.dir]);
  for (const l of room.lasers) put(l.pos, '=');
  if (state) {
    for (const id of litTiles(state))
      put({ x: id % room.width, y: Math.floor(id / room.width) }, '~');
  }
  for (const b of state?.boxes ?? room.boxes) put(b, '*');
  if (state) {
    state.ghostPos.forEach((g, i) => put(g, i < 9 ? String(i + 1) : '&'));
    put(state.playerPos, '@');
  }
  return rows.map((r) => r.join(''));
}

/** True if `pos` is outside the grid or a wall: blocked no matter what the world does. */
export function isPermanentlyBlocked(room: Room, pos: Pos): boolean {
  if (pos.x < 0 || pos.y < 0 || pos.x >= room.width || pos.y >= room.height) return true;
  return room.walls.some((w) => samePos(w, pos));
}
