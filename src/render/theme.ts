import { activePalette } from './palettes';

/** UI colours. Sprites have their own palettes (sprites/art.ts). */
export const THEME = {
  bg: 0x14161c,
  floor: 0x222631,
  floorLine: 0x2b3040,
  wall: 0x3b4254,
  wallTop: 0x4a5368,
  exit: 0x7cffb2,
  player: 0xffffff,
  hud: 0x2b3040,
  hudFill: 0xe8ecf4,
  hudDim: 0x4a5368,
  star: 0xffd54f,
  box: 0xa1887f,
  boxTop: 0xbcaaa4,
  oneWay: 0x5a6478,
  laser: 0xff4d6d,
  button: 0x2b3040,
  buttonIcon: 0xc8d0e0,
} as const;

export const LINK_COLORS: Record<string, number> = {
  a: 0xe0b040,
  b: 0x40c0a0,
  c: 0xd060a0,
  d: 0x8fa8ff,
  e: 0xff9f43,
  f: 0xb388ff,
  g: 0x7cd67c,
  h: 0xff6b6b,
};

/** Ghost colour from the active cosmetic palette (see palettes.ts). */
export const ghostColor = (i: number): number => {
  const colors = activePalette().colors;
  return colors[i % colors.length] ?? 0xffffff;
};
export const linkColor = (link: string): number => LINK_COLORS[link] ?? 0xc0c0c0;

/** Animation timings in ms. */
export const TIMING = { step: 140, undo: 80, loopReset: 700, bump: 110 } as const;

/** UI font (bundled, OFL): public/fonts/PixelifySans.ttf, digits from Silkscreen-digits.ttf. */
export const FONT = '"Pixelify Sans", system-ui, sans-serif';
