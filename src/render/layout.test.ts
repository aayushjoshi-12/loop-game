import { describe, expect, it } from 'vitest';
import { computeLayout, shareOffsets, tileAt, tileCenter } from './layout';

describe('layout', () => {
  it('fits the grid inside the viewport between HUD and controls', () => {
    for (const [vw, vh] of [
      [1280, 720],
      [390, 844],
      [844, 390],
    ] as const) {
      const l = computeLayout(vw, vh, 10, 10);
      expect(l.gridX).toBeGreaterThanOrEqual(0);
      expect(l.gridX + l.tile * 10).toBeLessThanOrEqual(vw);
      expect(l.gridY).toBeGreaterThanOrEqual(l.hud.y + l.hud.h);
      expect(l.gridY + l.tile * 10).toBeLessThanOrEqual(l.controls.y);
    }
  });

  it('maps tiles to pixels and back', () => {
    const l = computeLayout(800, 800, 7, 6);
    const c = tileCenter(l, { x: 3, y: 2 });
    expect(tileAt(l, c.x, c.y)).toEqual({ x: 3, y: 2 });
    expect(tileAt(l, l.gridX - 1, l.gridY)).toBeUndefined();
    expect(tileAt(l, l.gridX + l.tile * 7, l.gridY)).toBeUndefined();
  });

  it('spreads actors that share a tile', () => {
    expect(shareOffsets(1)).toEqual([{ x: 0, y: 0 }]);
    const three = shareOffsets(3);
    expect(new Set(three.map((o) => `${o.x},${o.y}`)).size).toBe(3);
  });
});
