import type { Action, Direction, Pos } from '../core';

/** Minimum swipe length in CSS pixels before a drag counts as a swipe. */
export const SWIPE_MIN = 24;

export type KeyCommand = Action | 'undo' | 'restart' | 'hint' | 'menu' | 'help' | 'sound';

const KEYS: Record<string, KeyCommand> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  Space: 'wait',
  Period: 'wait',
  KeyZ: 'undo',
  Backspace: 'undo',
  KeyR: 'restart',
  KeyH: 'hint',
  Escape: 'menu',
  Slash: 'help',
  F1: 'help',
  KeyM: 'sound',
};

/** Map a KeyboardEvent.code to a command, or undefined. */
export function keyCommand(code: string): KeyCommand | undefined {
  return KEYS[code];
}

/** A drag from (0,0) by (dx,dy): a direction if long enough, else undefined (it's a tap). */
export function swipeDirection(dx: number, dy: number, min = SWIPE_MIN): Direction | undefined {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return undefined;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** A tap on grid tile `tile` while the player is at `player`: adjacent = move, self = wait. */
export function tapAction(player: Pos, tile: Pos): Action | undefined {
  const dx = tile.x - player.x;
  const dy = tile.y - player.y;
  if (dx === 0 && dy === 0) return 'wait';
  if (Math.abs(dx) + Math.abs(dy) !== 1) return undefined;
  if (dx === 1) return 'right';
  if (dx === -1) return 'left';
  return dy === 1 ? 'down' : 'up';
}
