import Phaser from 'phaser';
import * as art from './art';
import { LINK_COLORS, ghostColor } from '../theme';

interface Entry {
  readonly def: art.SpriteDef;
  readonly scanlines?: boolean;
  /** Multiply every pixel by this colour (ghost tints for DOM previews). */
  readonly tint?: number;
}

const LINKS = 'abcdefgh'.split('');

/** Every sprite key the game uses. */
export function spriteKeys(): string[] {
  return Object.keys(entries());
}

function entries(): Record<string, Entry> {
  const dave = art.DAVE_PALETTE;
  const ghost = art.ghostPalette();
  const e: Record<string, Entry> = {
    dave: { def: { rows: art.DAVE_STAND, palette: dave } },
    dave_step: { def: { rows: art.DAVE_STEP, palette: dave } },
    dave_blink: { def: { rows: art.DAVE_BLINK, palette: dave } },
    ghost: { def: { rows: art.DAVE_STAND, palette: ghost }, scanlines: true },
    ghost_step: { def: { rows: art.DAVE_STEP, palette: ghost }, scanlines: true },
    box: { def: art.BOX },
    elevator: { def: art.ELEVATOR },
    elevator_open: { def: art.ELEVATOR_OPEN },
    start: { def: art.START_MARK },
    oneway: { def: art.ONE_WAY },
    emitter: { def: art.EMITTER },
    beam: { def: art.BEAM },
    device: { def: art.DEVICE },
    clock_rewind: { def: art.CLOCK_REWIND },
    carpet0: { def: art.carpet(0) },
    carpet1: { def: art.carpet(1) },
    wall: { def: art.wallTop() },
    wall_front: { def: art.wallFront() },
    wall_deep: { def: art.wallDeep() },
  };
  for (const [k, def] of Object.entries(art.DECOR)) e[`decor_${k}`] = { def };
  for (const l of LINKS) {
    const slots = art.linkSlots(LINK_COLORS[l] ?? 0xc0c0c0);
    const withSlots = (d: art.SpriteDef) => ({
      def: { ...d, palette: { ...d.palette, ...slots } },
    });
    e[`plate_up_${l}`] = withSlots(art.PLATE_UP);
    e[`plate_down_${l}`] = withSlots(art.PLATE_DOWN);
    e[`door_${l}`] = withSlots(art.DOOR_CLOSED);
    e[`door_open_${l}`] = withSlots(art.DOOR_OPEN);
  }
  for (let i = 0; i < 4; i++) {
    e[`ghost_${i}`] = {
      def: { rows: art.DAVE_STAND, palette: ghost },
      scanlines: true,
      tint: ghostColor(i),
    };
  }
  return e;
}

let cache: Record<string, Entry> | undefined;
const ghostCache = new Map<number, HTMLCanvasElement>();

/** Past Dave #i as a tinted canvas (for Canvas2D rendering, e.g. the replay video). */
export function ghostCanvas(i: number): HTMLCanvasElement {
  let c = ghostCache.get(i);
  if (!c) {
    const key = `ghost_tint_${i}`;
    all()[key] = {
      def: { rows: art.DAVE_STAND, palette: art.ghostPalette() },
      scanlines: true,
      tint: ghostColor(i),
    };
    c = spriteCanvas(key);
    ghostCache.set(i, c);
  }
  return c;
}

const plainCache = new Map<string, HTMLCanvasElement>();

/** Cached 16x16 canvas for a sprite key. */
export function spriteCanvasCached(key: string): HTMLCanvasElement {
  let c = plainCache.get(key);
  if (!c) {
    c = spriteCanvas(key);
    plainCache.set(key, c);
  }
  return c;
}
const all = () => (cache ??= entries());

/** Draw a sprite into a canvas, `scale` device pixels per art pixel. */
export function spriteCanvas(key: string, scale = 1): HTMLCanvasElement {
  const entry = all()[key];
  if (!entry) throw new Error(`unknown sprite ${key}`);
  const px = art.rasterize(entry.def, entry.scanlines ? { scanlines: true } : {});
  if (entry.tint !== undefined) {
    const tr = (entry.tint >> 16) & 255;
    const tg = (entry.tint >> 8) & 255;
    const tb = entry.tint & 255;
    for (let i = 0; i < px.length; i += 4) {
      px[i] = ((px[i] ?? 0) * tr) / 255;
      px[i + 1] = ((px[i + 1] ?? 0) * tg) / 255;
      px[i + 2] = ((px[i + 2] ?? 0) * tb) / 255;
      if ((px[i + 3] ?? 0) > 0) px[i + 3] = Math.round((px[i + 3] ?? 0) * 0.8);
    }
  }
  const w = entry.def.rows[0]?.length ?? 16;
  const h = entry.def.rows.length;
  const src = document.createElement('canvas');
  src.width = w;
  src.height = h;
  src.getContext('2d')?.putImageData(new ImageData(px, w, h), 0, 0);
  if (scale === 1) return src;
  const out = document.createElement('canvas');
  out.width = w * scale;
  out.height = h * scale;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, out.width, out.height);
  }
  return out;
}

const urls = new Map<string, string>();

/** A data URL for <img> tags in DOM overlays (story, help). Render with image-rendering: pixelated. */
export function spriteUrl(key: string): string {
  let u = urls.get(key);
  if (!u) {
    u = spriteCanvas(key, 4).toDataURL();
    urls.set(key, u);
  }
  return u;
}

/** Register every sprite as a crisp (nearest-neighbour) Phaser texture. Call once at boot. */
export function registerTextures(scene: Phaser.Scene): void {
  for (const key of Object.keys(all())) {
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.addCanvas(key, spriteCanvas(key));
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
