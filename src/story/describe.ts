import { activePlates, litTiles, samePos, type GameState, type Pos } from '../core';
import { LINK_NAMES } from './script';

const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' } as const;

/** Hover text for a tile: what is there and what it does. Pure. */
export function describeTile(state: GameState, pos: Pos): string | undefined {
  const room = state.room;
  const color = (link: string) => LINK_NAMES[link] ?? link;
  if (samePos(state.playerPos, pos)) return 'Dave (you). The current loop.';
  const ghost = state.ghostPos.findIndex((g) => samePos(g, pos));
  if (ghost >= 0)
    return `Past Dave #${ghost + 1}. Repeats loop ${ghost + 1}'s moves exactly, whatever happens.`;
  if (state.boxes.some((b) => samePos(b, pos)))
    return 'Box marked GARY. Walk into it to push it. Holds buttons down.';
  const laser = room.lasers.find((l) => samePos(l.pos, pos));
  if (laser)
    return 'Security laser. "Mostly for show." Boxes, closed doors and Past Daves block its beam.';
  if (room.walls.some((w) => samePos(w, pos))) return 'Wall. Load-bearing. Emotionally, too.';
  if (samePos(room.exit, pos)) return 'Elevator to The Weekend. Get Dave in here.';
  const door = room.doors.findIndex((d) => samePos(d.pos, pos));
  if (door >= 0) {
    const d = room.doors[door];
    if (d) {
      const open = state.openDoors[door] === true;
      return `${cap(color(d.link))} door (${open ? 'open' : 'closed'}). Open while every ${color(d.link)} button is pressed.`;
    }
  }
  const plate = room.plates.findIndex((p) => samePos(p.pos, pos));
  if (plate >= 0) {
    const p = room.plates[plate];
    if (p) {
      const on = activePlates(state)[plate] === true;
      return `${cap(color(p.link))} button (${on ? 'pressed' : 'not pressed'}). Says DO NOT STAND HERE. Standing here opens the ${color(p.link)} door.`;
    }
  }
  const one = room.oneWays.find((o) => samePos(o.pos, pos));
  if (one)
    return `One-way hallway (${ARROWS[one.dir]}). Enter only moving ${one.dir}; no stepping back. HR said so.`;
  if (litTiles(state).has(pos.y * room.width + pos.x))
    return 'Laser beam. Dave cannot walk in. Boxes can.';
  if (samePos(room.start, pos)) return 'Start mark. Every loop begins here.';
  return undefined;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
