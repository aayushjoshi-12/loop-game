import {
  activePlates,
  litTiles,
  samePos,
  type Direction,
  type GameState,
  type LoopTrace,
  type Pos,
  type Room,
} from '../../core';
import { computeLayout, shareOffsets, tileCenter, type Layout } from '../layout';
import { THEME, ghostColor, linkColor } from '../theme';
import { frameAt, type Timeline } from './timeline';

export const VIDEO_W = 1080;
export const VIDEO_H = 1920;

const hex = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Layout for the vertical video: HUD on top, grid centred, a free band at the bottom. */
export function videoLayout(room: Room): Layout {
  return computeLayout(VIDEO_W, VIDEO_H, room.width, room.height, 2.5);
}

/**
 * Draw one video frame at time `ms`. Positions are interpolated between consecutive simulated
 * states; nothing here decides rules.
 */
export function drawReplayFrame(
  ctx: CanvasRenderingContext2D,
  room: Room,
  segments: readonly LoopTrace[],
  tl: Timeline,
  ms: number,
  layout: Layout = videoLayout(room),
): void {
  const pos = frameAt(tl, ms);
  const trace = segments[pos.segment] ?? [];
  const lastIdx = trace.length - 1;
  let from: GameState | undefined;
  let to: GameState | undefined;
  let t = 0;
  if (pos.kind === 'intro') from = to = trace[0];
  else if (pos.kind === 'step') {
    from = trace[pos.step];
    to = trace[pos.step + 1];
    t = ease(pos.t);
  } else from = to = trace[lastIdx];
  if (!from || !to) return;

  ctx.fillStyle = hex(THEME.bg);
  ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  // Fade between segments.
  const fade = pos.kind === 'gap' ? pos.t : pos.kind === 'intro' && pos.segment > 0 ? 1 - pos.t : 0;

  drawRoom(ctx, room, layout, t < 0.5 ? from : to);
  drawBoxes(ctx, layout, from, to, t);
  drawLasers(ctx, room, layout, t < 0.5 ? from : to);
  drawActors(ctx, layout, from, to, t);
  drawHud(ctx, layout, t < 0.5 ? from : to, room.loopLength);

  const end = trace[lastIdx];
  if (pos.kind === 'outro' && end?.solved) drawBurst(ctx, layout, room.exit, pos.t);
  if (pos.kind === 'gap' && !end?.solved) drawMiss(ctx, pos.t);
  if (fade > 0) {
    ctx.fillStyle = hex(THEME.bg, fade);
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  }
}

function drawRoom(ctx: CanvasRenderingContext2D, room: Room, l: Layout, state: GameState): void {
  const { tile } = l;
  for (let y = 0; y < room.height; y++) {
    for (let x = 0; x < room.width; x++) {
      const px = l.gridX + x * tile;
      const py = l.gridY + y * tile;
      const wall = room.walls.some((w) => w.x === x && w.y === y);
      ctx.fillStyle = hex(wall ? THEME.wall : THEME.floor);
      ctx.fillRect(px, py, tile, tile);
      if (wall) {
        ctx.fillStyle = hex(THEME.wallTop);
        ctx.fillRect(px + tile * 0.04, py + tile * 0.04, tile * 0.92, tile * 0.55);
      } else {
        ctx.strokeStyle = hex(THEME.floorLine);
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, tile - 2, tile - 2);
      }
    }
  }
  const e = tileCenter(l, room.exit);
  ctx.strokeStyle = hex(THEME.exit);
  ctx.lineWidth = tile * 0.07;
  ctx.strokeRect(e.x - tile * 0.32, e.y - tile * 0.32, tile * 0.64, tile * 0.64);
  ctx.fillStyle = hex(THEME.exit, 0.35);
  ctx.fillRect(e.x - tile * 0.16, e.y - tile * 0.16, tile * 0.32, tile * 0.32);

  for (const o of room.oneWays) {
    const c = tileCenter(l, o.pos);
    const [dx, dy] = DIR[o.dir];
    ctx.strokeStyle = hex(THEME.oneWay);
    ctx.lineWidth = tile * 0.08;
    for (const k of [-0.18, 0.12]) {
      const tx = c.x + dx * (k + 0.14) * tile;
      const ty = c.y + dy * (k + 0.14) * tile;
      ctx.beginPath();
      ctx.moveTo(tx - dx * 0.16 * tile - dy * 0.2 * tile, ty - dy * 0.16 * tile + dx * 0.2 * tile);
      ctx.lineTo(tx, ty);
      ctx.lineTo(tx - dx * 0.16 * tile + dy * 0.2 * tile, ty - dy * 0.16 * tile - dx * 0.2 * tile);
      ctx.stroke();
    }
  }
  const plates = activePlates(state);
  room.plates.forEach((p, i) => {
    const c = tileCenter(l, p.pos);
    const r = tile * 0.36;
    ctx.fillStyle = hex(linkColor(p.link), plates[i] ? 0.9 : 0.25);
    ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
    ctx.strokeStyle = hex(linkColor(p.link));
    ctx.lineWidth = tile * 0.05;
    ctx.strokeRect(c.x - r, c.y - r, r * 2, r * 2);
  });
  room.doors.forEach((d, i) => {
    const px = l.gridX + d.pos.x * tile;
    const py = l.gridY + d.pos.y * tile;
    if (state.openDoors[i]) {
      ctx.strokeStyle = hex(linkColor(d.link), 0.6);
      ctx.lineWidth = tile * 0.05;
      ctx.strokeRect(px + tile * 0.08, py + tile * 0.08, tile * 0.84, tile * 0.84);
    } else {
      ctx.fillStyle = hex(linkColor(d.link), 0.85);
      ctx.fillRect(px + tile * 0.04, py + tile * 0.04, tile * 0.92, tile * 0.92);
    }
  });
}

const DIR: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

function drawBoxes(
  ctx: CanvasRenderingContext2D,
  l: Layout,
  a: GameState,
  b: GameState,
  t: number,
): void {
  const r = l.tile * 0.4;
  a.boxes.forEach((p, i) => {
    const q = b.boxes[i] ?? p;
    const ca = tileCenter(l, p);
    const cb = tileCenter(l, q);
    const x = ca.x + (cb.x - ca.x) * t;
    const y = ca.y + (cb.y - ca.y) * t;
    ctx.fillStyle = hex(THEME.box);
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = hex(THEME.boxTop);
    ctx.fillRect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.25);
  });
}

function drawLasers(ctx: CanvasRenderingContext2D, room: Room, l: Layout, s: GameState): void {
  if (room.lasers.length === 0) return;
  const lit = litTiles(s);
  for (const laser of room.lasers) {
    const [dx, dy] = DIR[laser.dir];
    let p = { x: laser.pos.x + dx, y: laser.pos.y + dy };
    let last: Pos | undefined;
    while (lit.has(p.y * room.width + p.x)) {
      last = p;
      p = { x: p.x + dx, y: p.y + dy };
    }
    const c = tileCenter(l, laser.pos);
    const start = { x: c.x + dx * l.tile * 0.3, y: c.y + dy * l.tile * 0.3 };
    ctx.fillStyle = hex(THEME.laser);
    ctx.beginPath();
    ctx.arc(start.x, start.y, l.tile * 0.14, 0, Math.PI * 2);
    ctx.fill();
    if (!last) continue;
    const e = tileCenter(l, last);
    const end = { x: e.x + dx * l.tile * 0.5, y: e.y + dy * l.tile * 0.5 };
    for (const [w, a] of [
      [0.16, 0.25],
      [0.05, 1],
    ] as const) {
      ctx.strokeStyle = hex(THEME.laser, a);
      ctx.lineWidth = l.tile * w;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
  }
}

function placed(l: Layout, s: GameState): { x: number; y: number }[] {
  const all: Pos[] = [...s.ghostPos, s.playerPos];
  return all.map((p, i) => {
    const sharing = all.map((q, j) => (samePos(q, p) ? j : -1)).filter((j) => j >= 0);
    const off = shareOffsets(sharing.length)[sharing.indexOf(i)] ?? { x: 0, y: 0 };
    const c = tileCenter(l, p);
    return { x: c.x + off.x * l.tile, y: c.y + off.y * l.tile };
  });
}

function drawActors(
  ctx: CanvasRenderingContext2D,
  l: Layout,
  a: GameState,
  b: GameState,
  t: number,
): void {
  const pa = placed(l, a);
  const pb = placed(l, b);
  const n = pa.length;
  for (let i = 0; i < n; i++) {
    const p = pa[i];
    const q = pb[i] ?? p;
    if (!p || !q) continue;
    const x = p.x + (q.x - p.x) * t;
    const y = p.y + (q.y - p.y) * t;
    const live = i === n - 1;
    if (live) {
      ctx.fillStyle = hex(THEME.player, 0.18);
      circle(ctx, x, y, l.tile * 0.42);
      ctx.fillStyle = hex(THEME.player);
      circle(ctx, x, y, l.tile * 0.3);
    } else {
      ctx.fillStyle = hex(ghostColor(i), 0.8);
      circle(ctx, x, y, l.tile * 0.24);
      ctx.fillStyle = hex(THEME.bg);
      ctx.font = `bold ${Math.round(l.tile * 0.26)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x, y + 1);
    }
  }
}

function drawHud(ctx: CanvasRenderingContext2D, l: Layout, s: GameState, L: number): void {
  const { hud } = l;
  const left = L - s.step;
  const gap = 10;
  const segW = (hud.w - gap * (L - 1)) / L;
  const y = hud.y + hud.h * 0.6;
  for (let i = 0; i < L; i++) {
    ctx.fillStyle = i < left ? hex(THEME.hudFill) : hex(THEME.hudDim, 0.6);
    ctx.fillRect(hud.x + i * (segW + gap), y, segW, 24);
  }
  const loops = s.ghosts.length + 1;
  for (let i = 0; i < loops; i++) {
    ctx.fillStyle = i === loops - 1 ? hex(THEME.player) : hex(ghostColor(i));
    circle(ctx, VIDEO_W / 2 + (i - (loops - 1) / 2) * 70, y + 100, 22);
  }
}

function drawBurst(ctx: CanvasRenderingContext2D, l: Layout, exit: Pos, t: number): void {
  const c = tileCenter(l, exit);
  for (let k = 0; k < 3; k++) {
    const tt = Math.max(0, Math.min(1, t * 1.6 - k * 0.2));
    if (tt <= 0) continue;
    ctx.strokeStyle = hex(THEME.exit, 1 - tt);
    ctx.lineWidth = l.tile * 0.08;
    ctx.beginPath();
    ctx.arc(c.x, c.y, l.tile * (0.4 + tt * 4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** A loop that did not reach the exit: a brief red-tinted flash. */
function drawMiss(ctx: CanvasRenderingContext2D, t: number): void {
  ctx.fillStyle = `rgba(255,90,90,${0.25 * (1 - t)})`;
  ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
