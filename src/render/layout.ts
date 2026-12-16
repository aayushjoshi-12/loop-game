import type { Pos } from '../core';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Layout {
  readonly tile: number;
  /** Top-left pixel of the grid. */
  readonly gridX: number;
  readonly gridY: number;
  readonly cols: number;
  readonly rows: number;
  /** Step bar and loop dots. */
  readonly hud: Rect;
  /** Bottom row of buttons (wait, undo, restart). */
  readonly controls: Rect;
}

/** Fit a cols x rows grid plus HUD (top) and controls (bottom) into a viewport. */
export function computeLayout(
  vw: number,
  vh: number,
  cols: number,
  rows: number,
  /** Device pixels per CSS pixel; fixed sizes scale with it. */
  unit = 1,
): Layout {
  const pad = Math.round(Math.min(vw, vh) * 0.04);
  const hudH = Math.round(Math.max(52 * unit, Math.min(88 * unit, vh * 0.11)));
  const ctrlH = Math.round(Math.max(64 * unit, Math.min(96 * unit, vh * 0.12)));
  const availW = vw - pad * 2;
  const availH = vh - hudH - ctrlH - pad * 2;
  const raw = Math.max(8, Math.floor(Math.min(availW / cols, availH / rows)));
  // Pixel art is 16px: snap to a multiple of 16 (crisp, even pixels) unless that wastes >15%.
  const snapped = Math.floor(raw / 16) * 16;
  const tile = snapped >= 16 && snapped / raw > 0.85 ? snapped : raw;
  const gridW = tile * cols;
  const gridH = tile * rows;
  const gridX = Math.round((vw - gridW) / 2);
  const gridY = Math.round(hudH + pad + (availH - gridH) / 2);
  // Leave the top-right corner free for the help and sound buttons.
  const corner = 120 * unit;
  const hudW = Math.min(vw - pad * 2 - corner, Math.max(gridW, 280 * unit));
  const hudX = Math.round(Math.max(pad, Math.min((vw - hudW) / 2, vw - corner - hudW)));
  return {
    tile,
    gridX,
    gridY,
    cols,
    rows,
    hud: { x: hudX, y: Math.round(pad / 2), w: hudW, h: hudH },
    controls: { x: 0, y: vh - ctrlH, w: vw, h: ctrlH },
  };
}

/** Pixel centre of a tile. */
export function tileCenter(l: Layout, p: Pos): { x: number; y: number } {
  return { x: l.gridX + (p.x + 0.5) * l.tile, y: l.gridY + (p.y + 0.5) * l.tile };
}

/** Tile under a pixel, or undefined outside the grid. */
export function tileAt(l: Layout, px: number, py: number): Pos | undefined {
  const x = Math.floor((px - l.gridX) / l.tile);
  const y = Math.floor((py - l.gridY) / l.tile);
  return x >= 0 && y >= 0 && x < l.cols && y < l.rows ? { x, y } : undefined;
}

/**
 * Pixel offsets for `count` actors sharing one tile, so each stays visible.
 * Returns offsets as fractions of a tile.
 */
export function shareOffsets(count: number): { x: number; y: number }[] {
  if (count <= 1) return [{ x: 0, y: 0 }];
  const r = 0.2;
  return Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    return {
      x: Math.round(Math.cos(a) * r * 1000) / 1000,
      y: Math.round(Math.sin(a) * r * 1000) / 1000,
    };
  });
}
