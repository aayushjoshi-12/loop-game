import type { LinkedTile, Pos, Room, RoomJson } from './types';

export const ROOM_LIMITS = { minSize: 6, maxSize: 10, minLoop: 8, maxLoop: 30 } as const;

export class RoomError extends Error {
  constructor(roomId: string, message: string) {
    super(`room ${roomId}: ${message}`);
    this.name = 'RoomError';
  }
}

/** Parse and check a room file. Throws RoomError with a readable message on bad input. */
export function parseRoom(json: RoomJson): Room {
  const id = json.id;
  const fail = (msg: string): never => {
    throw new RoomError(id, msg);
  };
  const { minSize, maxSize, minLoop, maxLoop } = ROOM_LIMITS;

  const height = json.grid.length;
  const width = json.grid[0]?.length ?? 0;
  if (json.grid.some((row) => row.length !== width)) fail('grid rows must all be the same length');
  if (width < minSize || width > maxSize || height < minSize || height > maxSize) {
    fail(`grid is ${width}x${height}; must be ${minSize}x${minSize} to ${maxSize}x${maxSize}`);
  }
  if (
    !Number.isInteger(json.loopLength) ||
    json.loopLength < minLoop ||
    json.loopLength > maxLoop
  ) {
    fail(`loopLength ${json.loopLength} must be an integer from ${minLoop} to ${maxLoop}`);
  }
  if (json.par !== undefined && (!Number.isInteger(json.par) || json.par < 1)) {
    fail(`par ${json.par} must be a positive integer`);
  }

  const walls: Pos[] = [];
  const plates: LinkedTile[] = [];
  const doors: LinkedTile[] = [];
  const starts: Pos[] = [];
  const exits: Pos[] = [];

  json.grid.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const pos = { x, y };
      if (ch === '#') walls.push(pos);
      else if (ch === 'S') starts.push(pos);
      else if (ch === 'E') exits.push(pos);
      else if (ch >= 'a' && ch <= 'z') plates.push({ pos, link: ch });
      else if (ch >= 'A' && ch <= 'Z') doors.push({ pos, link: ch.toLowerCase() });
      else if (ch !== '.') fail(`unknown tile '${ch}' at ${x},${y}`);
    });
  });

  const start =
    starts.length === 1 ? starts[0] : fail(`needs exactly one start S, found ${starts.length}`);
  const exit =
    exits.length === 1 ? exits[0] : fail(`needs exactly one exit E, found ${exits.length}`);
  if (!start || !exit) return fail('unreachable');

  for (const door of doors) {
    if (!plates.some((p) => p.link === door.link)) {
      fail(
        `door ${door.link.toUpperCase()} at ${door.pos.x},${door.pos.y} has no plate ${door.link}`,
      );
    }
  }
  for (const plate of plates) {
    if (!doors.some((d) => d.link === plate.link)) {
      fail(
        `plate ${plate.link} at ${plate.pos.x},${plate.pos.y} has no door ${plate.link.toUpperCase()}`,
      );
    }
  }

  return {
    id,
    name: json.name ?? id,
    width,
    height,
    loopLength: json.loopLength,
    ...(json.par !== undefined ? { par: json.par } : {}),
    walls,
    start,
    exit,
    plates,
    doors,
  };
}
