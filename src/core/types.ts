export type Direction = 'up' | 'down' | 'left' | 'right';
export type Action = Direction | 'wait';

export const ACTIONS: readonly Action[] = ['up', 'down', 'left', 'right', 'wait'];

/** Grid position. Integers only: core never uses floating-point positions. */
export interface Pos {
  readonly x: number;
  readonly y: number;
}

/** A plate or door. Door `A` is linked to every plate `a`. */
export interface LinkedTile {
  readonly pos: Pos;
  /** Lowercase link letter, shared by a door and its plates. */
  readonly link: string;
}

/** A tile with a direction: one-way tiles and laser emitters. */
export interface DirTile {
  readonly pos: Pos;
  readonly dir: Direction;
}

export interface Room {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly loopLength: number;
  readonly par?: number;
  readonly walls: readonly Pos[];
  readonly start: Pos;
  readonly exit: Pos;
  readonly plates: readonly LinkedTile[];
  readonly doors: readonly LinkedTile[];
  /** Box start positions. */
  readonly boxes: readonly Pos[];
  /** One-way tiles: enter only moving in `dir`; never leave moving against it. */
  readonly oneWays: readonly DirTile[];
  /** Laser emitters (they sit on wall tiles) and the direction they fire. */
  readonly lasers: readonly DirTile[];
  /** The solver's par solution, one input list per loop, if stored. */
  readonly solution?: readonly (readonly Action[])[];
}

/** Room file format in src/levels/*.json. */
export interface RoomJson {
  readonly id: string;
  readonly name?: string;
  readonly loopLength: number;
  readonly par?: number;
  /**
   * One string per row, top to bottom. `#` wall, `.` floor, `S` start, `E` exit,
   * `a`-`h` pressure plate, `A`-`H` door (opens while all plates of the same letter are active),
   * `*` box, `>` `<` `^` `v` one-way tile.
   */
  readonly grid: readonly string[];
  /** Laser emitters. Each must sit on a `#` tile of the grid. */
  readonly lasers?: readonly { readonly x: number; readonly y: number; readonly dir: Direction }[];
  /**
   * A par solution from the solver, one string per loop: U D L R W. Written by
   * `npm run solve -- <file> --write`; used for the hint ghost.
   */
  readonly solution?: readonly string[];
}
