import { describe, expect, it } from 'vitest';
import * as art from './art';

const PLATE_SLOTS = art.linkSlots(0xe0b040);

function all(): [string, art.SpriteDef][] {
  const d = art.DAVE_PALETTE;
  return [
    ['dave', { rows: art.DAVE_STAND, palette: d }],
    ['dave_step', { rows: art.DAVE_STEP, palette: d }],
    ['dave_blink', { rows: art.DAVE_BLINK, palette: d }],
    ['ghost', { rows: art.DAVE_STAND, palette: art.ghostPalette() }],
    ['box', art.BOX],
    ['plate_up', { ...art.PLATE_UP, palette: { ...art.PLATE_UP.palette, ...PLATE_SLOTS } }],
    ['plate_down', { ...art.PLATE_DOWN, palette: { ...art.PLATE_DOWN.palette, ...PLATE_SLOTS } }],
    ['door', { ...art.DOOR_CLOSED, palette: { ...art.DOOR_CLOSED.palette, ...PLATE_SLOTS } }],
    ['door_open', { ...art.DOOR_OPEN, palette: { ...art.DOOR_OPEN.palette, ...PLATE_SLOTS } }],
    ['elevator', art.ELEVATOR],
    ['elevator_open', art.ELEVATOR_OPEN],
    ['start', art.START_MARK],
    ['oneway', art.ONE_WAY],
    ['emitter', art.EMITTER],
    ['device', art.DEVICE],
    ['clock_rewind', art.CLOCK_REWIND],
    ['carpet0', art.carpet(0)],
    ['carpet1', art.carpet(1)],
    ['wall', art.wallTop()],
    ['wall_front', art.wallFront()],
    ['wall_deep', art.wallDeep()],
    ...Object.entries(art.DECOR),
  ];
}

describe('pixel art', () => {
  it.each(all())('%s is 16x16 and every pixel has a colour', (_k, def) => {
    expect(def.rows).toHaveLength(16);
    for (const row of def.rows) expect(row).toHaveLength(16);
    expect(() => art.rasterize(def)).not.toThrow();
  });

  it('derives link colour slots and scanlines', () => {
    expect(PLATE_SLOTS['X']).toBe('#e0b040');
    const px = art.rasterize(art.BOX, { scanlines: true });
    // Row 2 is opaque outline; row 3 (odd) is dimmed.
    expect(px[(2 * 16 + 1) * 4 + 3]).toBe(255);
    expect(px[(3 * 16 + 1) * 4 + 3]).toBe(150);
  });
});
