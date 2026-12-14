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
}

/** Room file format in src/levels/*.json. */
export interface RoomJson {
  readonly id: string;
  readonly name?: string;
  readonly loopLength: number;
  readonly par?: number;
  /**
   * One string per row, top to bottom. `#` wall, `.` floor, `S` start, `E` exit,
   * `a`-`z` pressure plate, `A`-`Z` door (opens while all plates of the same letter are active).
   */
  readonly grid: readonly string[];
}
