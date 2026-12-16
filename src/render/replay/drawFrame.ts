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
import { roomStory } from '../../story/script';
import { ghostCanvas, spriteCanvasCached } from '../sprites/textures';
import { FONT, THEME } from '../theme';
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
  title = roomStory(room.id, room.name).title,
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

  ctx.fillStyle = '#14161c';
  ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  // Fade between segments.
  const fade = pos.kind === 'gap' ? pos.t : pos.kind === 'intro' && pos.segment > 0 ? 1 - pos.t : 0;

  drawRoom(ctx, room, layout, t < 0.5 ? from : to);
  drawBoxes(ctx, layout, from, to, t);
  drawLasers(ctx, room, layout, t < 0.5 ? from : to);
  drawActors(ctx, layout, from, to, t);
  drawHud(ctx, layout, t < 0.5 ? from : to, room.loopLength, title);
  drawBrand(ctx);

  const end = trace[lastIdx];
  if (pos.kind === 'outro' && end?.solved) drawBurst(ctx, layout, room.exit, pos.t);
  if (pos.kind === 'gap' && !end?.solved) drawMiss(ctx, pos.t);
  if (fade > 0) {
    ctx.fillStyle = hex(THEME.bg, fade);
    ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  }
}

const img = spriteCanvasCached;

function blit(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  cx: number,
  cy: number,
  size: number,
  angle = 0,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (angle) ctx.rotate((angle * Math.PI) / 180);
  ctx.drawImage(src, -size / 2, -size / 2, size, size);
  ctx.restore();
}

const isWall = (room: Room, x: number, y: number) =>
  x < 0 ||
  y < 0 ||
  x >= room.width ||
  y >= room.height ||
  room.walls.some((w) => w.x === x && w.y === y);

function drawRoom(ctx: CanvasRenderingContext2D, room: Room, l: Layout, state: GameState): void {
  const { tile } = l;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < room.height; y++) {
    for (let x = 0; x < room.width; x++) {
      const cx = l.gridX + (x + 0.5) * tile;
      const cy = l.gridY + (y + 0.5) * tile;
      if (isWall(room, x, y)) {
        const front = !isWall(room, x, y + 1);
        let deep = !front;
        for (let dy = -1; dy <= 1 && deep; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < room.width && ny < room.height && !isWall(room, nx, ny))
              deep = false;
          }
        blit(ctx, img(deep ? 'wall_deep' : front ? 'wall_front' : 'wall'), cx, cy, tile);
      } else {
        blit(ctx, img((x + y) % 2 === 0 ? 'carpet0' : 'carpet1'), cx, cy, tile);
        if (isWall(room, x, y - 1)) {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(cx - tile / 2, cy - tile / 2, tile, tile * 0.18);
        }
      }
    }
  }
  const st = tileCenter(l, room.start);
  blit(ctx, img('start'), st.x, st.y, tile);
  for (const o of room.oneWays) {
    const c = tileCenter(l, o.pos);
    blit(ctx, img('oneway'), c.x, c.y, tile, ANGLE[o.dir]);
  }
  for (const laser of room.lasers) {
    const c = tileCenter(l, laser.pos);
    blit(ctx, img('emitter'), c.x, c.y, tile, ANGLE[laser.dir]);
  }
  const plates = activePlates(state);
  room.plates.forEach((p, i) => {
    const c = tileCenter(l, p.pos);
    blit(ctx, img(plates[i] ? `plate_down_${p.link}` : `plate_up_${p.link}`), c.x, c.y, tile);
  });
  room.doors.forEach((d, i) => {
    const c = tileCenter(l, d.pos);
    blit(ctx, img(state.openDoors[i] ? `door_open_${d.link}` : `door_${d.link}`), c.x, c.y, tile);
  });
  const e = tileCenter(l, room.exit);
  blit(ctx, img(state.solved ? 'elevator_open' : 'elevator'), e.x, e.y, tile);
}

const DIR: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const ANGLE: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };

function drawBoxes(
  ctx: CanvasRenderingContext2D,
  l: Layout,
  a: GameState,
  b: GameState,
  t: number,
): void {
  a.boxes.forEach((p, i) => {
    const q = b.boxes[i] ?? p;
    const ca = tileCenter(l, p);
    const cb = tileCenter(l, q);
    blit(ctx, img('box'), ca.x + (cb.x - ca.x) * t, ca.y + (cb.y - ca.y) * t, l.tile);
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
    if (!last) continue;
    const c = tileCenter(l, laser.pos);
    const start = { x: c.x + dx * l.tile * 0.45, y: c.y + dy * l.tile * 0.45 };
    const e = tileCenter(l, last);
    const end = { x: e.x + dx * l.tile * 0.5, y: e.y + dy * l.tile * 0.5 };
    for (const [w, color] of [
      [0.34, 'rgba(255,45,85,0.12)'],
      [0.18, 'rgba(255,45,85,0.3)'],
      [0.07, 'rgba(255,102,128,1)'],
      [0.025, 'rgba(255,224,230,1)'],
    ] as const) {
      ctx.strokeStyle = color;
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
  const order = [...Array(n).keys()].sort((i, j) => (pa[i]?.y ?? 0) - (pa[j]?.y ?? 0));
  for (const i of order) {
    const p = pa[i];
    const q = pb[i] ?? p;
    if (!p || !q) continue;
    const x = p.x + (q.x - p.x) * t;
    const y = p.y + (q.y - p.y) * t - l.tile * 0.08;
    const live = i === n - 1;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + l.tile * 0.44, l.tile * 0.3, l.tile * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    const walking = t > 0.15 && t < 0.85 && (p.x !== q.x || p.y !== q.y);
    const flip = q.x < p.x;
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.scale(-1, 1);
    const src = live ? img(walking ? 'dave_step' : 'dave') : ghostCanvas(i);
    ctx.drawImage(src, -l.tile * 0.46, -l.tile * 0.46, l.tile * 0.92, l.tile * 0.92);
    ctx.restore();
  }
}

function drawHud(
  ctx: CanvasRenderingContext2D,
  l: Layout,
  s: GameState,
  L: number,
  title: string,
): void {
  const { hud } = l;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd54f';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(title, VIDEO_W / 2, hud.y + 70, VIDEO_W * 0.9);
  const left = L - s.step;
  const gap = 10;
  const segW = (hud.w - gap * (L - 1)) / L;
  const y = hud.y + hud.h * 0.75;
  ctx.fillStyle = '#0e0f18';
  ctx.fillRect(hud.x - 8, y - 8, hud.w + 16, 40);
  for (let i = 0; i < L; i++) {
    ctx.fillStyle = i < left ? (left <= 3 ? '#ff6b6b' : '#7cffb2') : '#2d3350';
    ctx.fillRect(hud.x + i * (segW + gap), y, segW, 24);
  }
  const loops = s.ghosts.length + 1;
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < loops; i++) {
    const src = i === loops - 1 ? img('dave') : ghostCanvas(i);
    ctx.drawImage(src, VIDEO_W / 2 + (i - (loops - 1) / 2) * 90 - 40, y + 50, 80, 80);
  }
}

/** Bottom band: the game's name and a call to play. */
function drawBrand(ctx: CanvasRenderingContext2D): void {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd54f';
  ctx.font = `bold 120px ${FONT}`;
  ctx.fillText('LOOP', VIDEO_W / 2, VIDEO_H - 190);
  ctx.fillStyle = '#a9b0c0';
  ctx.font = `44px ${FONT}`;
  ctx.fillText('Leaving work is a team effort.', VIDEO_W / 2, VIDEO_H - 110);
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
