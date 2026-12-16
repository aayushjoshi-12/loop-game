/**
 * Hand-made 16x16 pixel art. Each sprite is rows of characters; each character maps to a colour
 * in its palette ('.' is transparent). Colour slots X/Y/Z are filled per link colour (plates and
 * doors). Pure data plus pixel helpers: no Phaser here, so it is unit tested.
 */

export type Pixels = readonly string[];
export type Palette = Readonly<Record<string, string>>;

export interface SpriteDef {
  readonly rows: Pixels;
  readonly palette: Palette;
}

const OUT = '#1c1a26';

export const DAVE_PALETTE: Palette = {
  k: OUT,
  h: '#6b4226',
  j: '#8c5a35',
  H: '#4b2c17',
  s: '#f1c27d',
  S: '#d9a066',
  e: OUT,
  w: '#f3f1ea',
  W: '#c8c6d6',
  r: '#d6453d',
  R: '#a1302a',
  p: '#3b4a6b',
  P: '#2c3852',
  b: '#23202b',
};

const DAVE_TOP: Pixels = [
  '................',
  '.....kkkkkk.....',
  '....khhhhhhk....',
  '...khhjhhhhhk...',
  '...khjhhhhhhk...',
  '...khsssssshk...',
  '...kssessessk...',
  '...kSssssssSk...',
  '...kSsHHHHsSk...',
  '....kSssssSk....',
  '...kwwwrrwwwk...',
  '..kWwwwrrwwwWk..',
  '..ksWwwRRwwWsk..',
  '...kPppppppPk...',
];

export const DAVE_STAND: Pixels = [...DAVE_TOP, '...kppk..kppk...', '...kbbk..kbbk...'];
export const DAVE_STEP: Pixels = [...DAVE_TOP, '....kppkkppk....', '....kbbkkbbk....'];
/** Blink frame: eyes closed. */
export const DAVE_BLINK: Pixels = DAVE_STAND.map((r, i) => (i === 6 ? '...kssSssSssk...' : r));

/**
 * Past Daves: the same drawing in light greys (tinted per ghost at runtime) with VHS scanlines,
 * because they are, technically, a recording.
 */
export function ghostPalette(): Palette {
  const grey: Record<string, string> = {};
  for (const [ch, hex] of Object.entries(DAVE_PALETTE)) {
    const l = luminance(hex);
    const v = Math.round(150 + l * 105);
    grey[ch] = rgbHex(v, v, v);
  }
  grey['k'] = '#7d86a8';
  grey['e'] = '#3a3f58';
  return grey;
}

export const BOX: SpriteDef = {
  palette: {
    k: '#3a2716',
    c: '#d9a86c',
    C: '#b98552',
    d: '#8a5f37',
    t: '#efe0b0',
    T: '#cdbd8e',
    m: '#3a2a1a',
  },
  rows: [
    '................',
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kcccccttccccck.',
    '.kcccccttccccck.',
    '.kcccccttccccck.',
    '.kcccccttccccck.',
    '.kdddddTTdddddk.',
    '.kCCCCCttCCCCCk.',
    '.kCmmCCttCCmCCk.',
    '.kCCmCCttCmCmCk.',
    '.kCmmCCttCCmCCk.',
    '.kCCCCCttCCCCCk.',
    '.kCCCCCttCCCCCk.',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
};

const METAL = { k: OUT, l: '#a9b0c0', g: '#7d8597', G: '#5b6274' };

export const PLATE_UP: SpriteDef = {
  palette: METAL,
  rows: [
    '................',
    '................',
    '..kkkkkkkkkkkk..',
    '..kllllllllllk..',
    '..klgZZZZZZgGk..',
    '..klZXXXXXXZGk..',
    '..klXXXXXXXXGk..',
    '..klXXXXXXXXGk..',
    '..klXXXXXXXXGk..',
    '..klYXXXXXXYGk..',
    '..klgYYYYYYgGk..',
    '..kGGGGGGGGGGk..',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
  ],
};

export const PLATE_DOWN: SpriteDef = {
  palette: METAL,
  rows: [
    '................',
    '................',
    '..kkkkkkkkkkkk..',
    '..kGGGGGGGGGGk..',
    '..kGgggggggglk..',
    '..kGgYYYYYYglk..',
    '..kGYYXXXXYYlk..',
    '..kGYXZZZZXYlk..',
    '..kGYXZZZZXYlk..',
    '..kGYYXXXXYYlk..',
    '..kGgYYYYYYglk..',
    '..kllllllllllk..',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
  ],
};

export const DOOR_CLOSED: SpriteDef = {
  palette: { ...METAL, w: '#dfe8f5' },
  rows: [
    'kkkkkkkkkkkkkkkk',
    'kggggggggggggggk',
    'kgXXXXXXXXXXXXGk',
    'kgXZZZZZZZZZZXGk',
    'kgXZwwwwwwwwZXGk',
    'kgXZwwwwwwwwZXGk',
    'kgXZZZZZZZZZZXGk',
    'kgXXXXXXXXXXXXGk',
    'kgXYYYYYYYYYYXGk',
    'kgXXXXXXXXXXXXGk',
    'kgXYYYYYYYYYYXGk',
    'kgXXXXXXXXXXXXGk',
    'kgXYYYYYYYYYYXGk',
    'kgXXXXXXXXXXXXGk',
    'kGGGGGGGGGGGGGGk',
    'kkkkkkkkkkkkkkkk',
  ],
};

export const DOOR_OPEN: SpriteDef = {
  palette: METAL,
  rows: [
    'kkkkkkkkkkkkkkkk',
    'kXYgggggggggggGk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXY...........Gk',
    'kXYGGGGGGGGGGGGk',
    'kkkkkkkkkkkkkkkk',
  ],
};

const ELEVATOR_PAL = {
  k: OUT,
  M: '#9aa3b5',
  n: '#7cffb2',
  d: '#c3cad8',
  D: '#8d95a8',
  l: '#e8edf6',
  y: '#ffd27a',
  Y: '#e8a94a',
};

export const ELEVATOR: SpriteDef = {
  palette: ELEVATOR_PAL,
  rows: [
    'kkkkkkkkkkkkkkkk',
    'kMMMMMMnnMMMMMMk',
    'kMkkkkkkkkkkkkMk',
    'kMkldddkkldddkMk',
    'kMkldddkkldddkMk',
    'kMkddddkkddddkMk',
    'kMkddddkkddddkMk',
    'kMkddddkkddddkMk',
    'kMkddddkkddddkMk',
    'kMkddddkkddddkMk',
    'kMkddddkkddddkMk',
    'kMkDdddkkDdddkMk',
    'kMkDDddkkDDddkMk',
    'kMkkkkkkkkkkkkMk',
    'kMMMMMMMMMMMMMMk',
    'kkkkkkkkkkkkkkkk',
  ],
};

export const ELEVATOR_OPEN: SpriteDef = {
  palette: ELEVATOR_PAL,
  rows: [
    'kkkkkkkkkkkkkkkk',
    'kMMMMMMnnMMMMMMk',
    'kMkkkkkkkkkkkkMk',
    'kMkdyyyyyyyydkMk',
    'kMkdyyyyyyyydkMk',
    'kMkdyyyyyyyydkMk',
    'kMkdyyyyyyyydkMk',
    'kMkdyyyyyyyydkMk',
    'kMkdyyyyyyyydkMk',
    'kMkdYYYYYYYYdkMk',
    'kMkdYYYYYYYYdkMk',
    'kMkDYYYYYYYYDkMk',
    'kMkDYYYYYYYYDkMk',
    'kMkkkkkkkkkkkkMk',
    'kMMMMMMMMMMMMMMk',
    'kkkkkkkkkkkkkkkk',
  ],
};

const EMPTY = '................';

export const START_MARK: SpriteDef = {
  palette: { t: '#f2c84b' },
  rows: [
    EMPTY,
    EMPTY,
    '..ttt......ttt..',
    '..t..........t..',
    '..t..........t..',
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    '..t..........t..',
    '..t..........t..',
    '..ttt......ttt..',
    EMPTY,
    EMPTY,
  ],
};

/** One-way paint, pointing right (rotated for other directions). */
export const ONE_WAY: SpriteDef = {
  palette: { y: '#f2c84b', Y: '#b8912c' },
  rows: [
    EMPTY,
    EMPTY,
    EMPTY,
    '...y.....y......',
    '...yy....yy.....',
    '....yy....yy....',
    '.....yy....yy...',
    '......yy....yy..',
    '......YY....YY..',
    '.....YY....YY...',
    '....YY....YY....',
    '...YY....YY.....',
    '...Y.....Y......',
    EMPTY,
    EMPTY,
    EMPTY,
  ],
};

/** Laser emitter facing right (rotated for other directions); sits on a wall tile. */
export const EMITTER: SpriteDef = {
  palette: { k: OUT, g: '#7d8597', G: '#4e5466', r: '#e63950', R: '#9c1f33', L: '#ffd0d8' },
  rows: [
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    '.........kkkkkk.',
    '.........kGgggk.',
    '.........kgrrRkk',
    '.........kgrLRrk',
    '.........kgrrRkk',
    '.........kGgggk.',
    '.........kkkkkk.',
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
    EMPTY,
  ],
};

/** A horizontal laser beam across a carpet tile (for cards and the help screen). */
export const BEAM: SpriteDef = {
  palette: { b: '#3b4a6b', r: '#e63950', R: '#9c1f33', L: '#ffd0d8' },
  rows: [
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'RRRRRRRRRRRRRRRR',
    'rrrrrrrrrrrrrrrr',
    'LLLLLLLLLLLLLLLL',
    'rrrrrrrrrrrrrrrr',
    'RRRRRRRRRRRRRRRR',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
    'bbbbbbbbbbbbbbbb',
  ],
};

/** The Time Synergy Device: a beige box with a dial and a smoking vent. */
export const DEVICE: SpriteDef = {
  palette: {
    k: OUT,
    b: '#d8cdb5',
    B: '#a99d84',
    r: '#e63950',
    g: '#7cffb2',
    w: '#f3f1ea',
    s: '#9aa3b5',
  },
  rows: [
    '.....s....s.....',
    '......s..s......',
    '.....s....s.....',
    '..kkkkkkkkkkkk..',
    '..kbbbbbbbbbbk..',
    '..kbkkkkbbrbbk..',
    '..kbkwwkbbbbbk..',
    '..kbkwkkbbgbbk..',
    '..kbkkkkbbbbbk..',
    '..kbbbbbbbbbbk..',
    '..kbBBBBBBBBbk..',
    '..kbbbbbbbbbbk..',
    '..kBBBBBBBBBBk..',
    '..kkkkkkkkkkkk..',
    '...kk......kk...',
    EMPTY,
  ],
};

/** A clock with rewind arrows, for the intro. */
export const CLOCK_REWIND: SpriteDef = {
  palette: { k: OUT, w: '#f3f1ea', r: '#e63950' },
  rows: [
    '.....kkkkkk.....',
    '...kkwwwwwwkk...',
    '..kwwwwkwwwwwk..',
    '.kwwwwwkwwwwwwk.',
    '.kwwwwwkwwwwwwk.',
    'kwwwwwwkwwwwwwwk',
    'kwwwwwwkwwwwwwwk',
    'kwwwwwwkkkkkwwwk',
    'kwwwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwwwk',
    '.kwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwk.',
    '..kwwwwwwwwwwk..',
    '...kkwwwwwwkk...',
    '.r..rkkkkkk.....',
    'rr.rr...........',
  ],
};

/** Wall-front decorations (drawn on the lower, front-facing part of a wall tile). */
export const DECOR: Readonly<Record<string, SpriteDef>> = {
  plant: {
    palette: { v: '#4caf50', V: '#2e7d32', k: OUT, o: '#c0653a', O: '#8f4526' },
    rows: [
      EMPTY,
      EMPTY,
      '......v..v......',
      '.....vVv.vv.....',
      '....vVvvvVv.....',
      '...vv.vVvvVv....',
      '....vvVvVvv.....',
      '.....vVvvVv.....',
      '......vVVv......',
      '.....kkkkkk.....',
      '.....kooook.....',
      '.....kooOok.....',
      '......kOOk......',
      '......kkkk......',
      EMPTY,
      EMPTY,
    ],
  },
  poster: {
    palette: { k: OUT, q: '#8ec5ff', c: '#555a6e', W: '#f3f1ea' },
    rows: [
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      '....kkkkkkkk....',
      '....kqqqqqqk....',
      '....kqqccqqk....',
      '....kqcccqqk....',
      '....kqqcqqqk....',
      '....kWWWWWWk....',
      '....kkkkkkkk....',
      EMPTY,
      EMPTY,
      EMPTY,
    ],
  },
  clock: {
    palette: { k: OUT, w: '#f3f1ea', r: '#e63950' },
    rows: [
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      '......kkkk......',
      '.....kwwwwk.....',
      '....kwwwkwwk....',
      '....kwwwkwwk....',
      '....kwwwkkrk....',
      '....kwwwwwwk....',
      '.....kwwwwk.....',
      '......kkkk......',
      EMPTY,
      EMPTY,
      EMPTY,
    ],
  },
  window: {
    palette: {
      k: OUT,
      a: '#6d5a9e',
      b: '#c0698a',
      o: '#f2955e',
      u: '#ffcf6e',
      n: '#3a3150',
    },
    rows: [
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      EMPTY,
      '..kkkkkkkkkkkk..',
      '..kaaaaakaaaak..',
      '..kbbbbbkbbbbk..',
      '..kooooukouuok..',
      '..kooouukooook..',
      '..knnonnknnnok..',
      '..knnnnnknnnnk..',
      '..kkkkkkkkkkkk..',
      EMPTY,
      EMPTY,
      EMPTY,
    ],
  },
  cooler: {
    palette: {
      k: OUT,
      Q: '#7ec8f0',
      q: '#c8ecff',
      w: '#f3f1ea',
      W: '#c8c6d6',
      R: '#e63950',
      B: '#4a7bd6',
    },
    rows: [
      EMPTY,
      EMPTY,
      '......kkkk......',
      '.....kQQQQk.....',
      '.....kQqQQk.....',
      '.....kQQQQk.....',
      '......kkkk......',
      '.....kwwwwk.....',
      '.....kwRwBk.....',
      '.....kwwwwk.....',
      '.....kWWWWk.....',
      '.....kWWWWk.....',
      '.....kkkkkk.....',
      EMPTY,
      EMPTY,
      EMPTY,
    ],
  },
};

// ---- procedural tiles -----------------------------------------------------------------------

/** A tiny deterministic hash for texture noise and decoration placement. */
export function hash2(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Office carpet tile: two variants laid in a checkerboard, fibres at right angles. */
export function carpet(variant: 0 | 1): SpriteDef {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let r = '';
    for (let x = 0; x < 16; x++) {
      const fibre = variant === 0 ? y % 4 === 0 : x % 4 === 0;
      const n = hash2(x, y, variant + 1);
      r += n > 0.9 ? 'd' : fibre ? 'F' : 'f';
    }
    rows.push(r);
  }
  return { rows, palette: { f: '#3d4b66', F: '#384560', d: '#4a5a7a' } };
}

const WALL_PAL = {
  t: '#d9ccb2',
  T: '#cbbd9f',
  e: '#f2ead9',
  f: '#a8977a',
  F: '#968569',
  b: '#5e5242',
  s: '#c4b597',
};

/** Top of a wall seen from above. */
export function wallTop(): SpriteDef {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let r = '';
    for (let x = 0; x < 16; x++) r += hash2(x, y, 7) > 0.85 ? 'T' : 't';
    rows.push(r);
  }
  return { rows, palette: WALL_PAL };
}

/** Solid wall far from any floor: a dark ceiling so rooms read clearly. */
export function wallDeep(): SpriteDef {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let r = '';
    for (let x = 0; x < 16; x++) r += hash2(x, y, 11) > 0.88 ? 'D' : 'd';
    rows.push(r);
  }
  return { rows, palette: { d: '#262a3d', D: '#2c3147' } };
}

/** A wall whose lower part faces the camera: top surface, edge, panelled face, baseboard. */
export function wallFront(): SpriteDef {
  const rows: string[] = [];
  for (let y = 0; y < 16; y++) {
    let r = '';
    for (let x = 0; x < 16; x++) {
      if (y < 5) r += hash2(x, y, 7) > 0.85 ? 'T' : 't';
      else if (y === 5) r += 'e';
      else if (y === 15) r += 'b';
      else if (y === 14) r += 's';
      else r += x % 8 === 0 ? 'F' : 'f';
    }
    rows.push(r);
  }
  return { rows, palette: WALL_PAL };
}

// ---- colour helpers -------------------------------------------------------------------------

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbHex(r: number, g: number, b: number): string {
  const c = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Fill the X (main), Y (dark) and Z (light) slots from one link colour. */
export function linkSlots(color: number): Palette {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  return {
    X: rgbHex(r, g, b),
    Y: rgbHex(r * 0.62, g * 0.62, b * 0.62),
    Z: rgbHex(r + (255 - r) * 0.45, g + (255 - g) * 0.45, b + (255 - b) * 0.45),
  };
}

/** RGBA bytes for a sprite (width = row length). Optional scanlines dim every other row. */
export function rasterize(
  def: SpriteDef,
  opts: { scanlines?: boolean } = {},
): Uint8ClampedArray<ArrayBuffer> {
  const h = def.rows.length;
  const w = def.rows[0]?.length ?? 0;
  const out = new Uint8ClampedArray(w * h * 4);
  def.rows.forEach((row, y) => {
    for (let x = 0; x < w; x++) {
      const ch = row[x] ?? '.';
      if (ch === '.') continue;
      const hex = def.palette[ch];
      if (!hex) throw new Error(`no colour for '${ch}'`);
      const [r, g, b] = hexToRgb(hex);
      const i = (y * w + x) * 4;
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = opts.scanlines && y % 2 === 1 ? 150 : 255;
    }
  });
  return out;
}
