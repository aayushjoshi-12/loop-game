/**
 * Cosmetic ghost palettes. Unlocked by total stars for now; selling some for real money (never
 * random packs) is deferred with the rest of milestone 7's store work.
 */
export interface Palette {
  readonly id: string;
  readonly colors: readonly number[];
  /** Total campaign stars needed to unlock. */
  readonly stars: number;
}

export const PALETTES: readonly Palette[] = [
  {
    id: 'classic',
    stars: 0,
    colors: [0x6ec6ff, 0xff8a65, 0xb388ff, 0x81c784, 0xf06292, 0x4dd0e1, 0xffb74d, 0x9575cd],
  },
  {
    id: 'sunset',
    stars: 15,
    colors: [0xff7e67, 0xffc15e, 0xf25f9a, 0xa66cff, 0xff9f43, 0xee5a6f, 0xffd56b, 0xc56cf0],
  },
  {
    id: 'ocean',
    stars: 35,
    colors: [0x48dbfb, 0x0abde3, 0x1dd1a1, 0x54a0ff, 0x00d2d3, 0x5f27cd, 0x10ac84, 0x2e86de],
  },
  {
    id: 'neon',
    stars: 60,
    colors: [0x39ff14, 0xff073a, 0x00f0ff, 0xfff01f, 0xff00e6, 0x7df9ff, 0xff6ec7, 0xccff00],
  },
];

/** Total stars needed to unlock ghost trails. */
export const TRAIL_STARS = 45;

let active: Palette = PALETTES[0] as Palette;

export function setPalette(id: string): void {
  active = PALETTES.find((p) => p.id === id) ?? active;
}

export function activePalette(): Palette {
  return active;
}
