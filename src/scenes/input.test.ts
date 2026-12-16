import { describe, expect, it } from 'vitest';
import { keyCommand, swipeDirection, tapAction } from './input';

describe('input mapping', () => {
  it('maps arrows, WASD, space, Z and R', () => {
    expect(keyCommand('ArrowUp')).toBe('up');
    expect(keyCommand('KeyD')).toBe('right');
    expect(keyCommand('Space')).toBe('wait');
    expect(keyCommand('KeyZ')).toBe('undo');
    expect(keyCommand('KeyR')).toBe('restart');
    expect(keyCommand('KeyQ')).toBeUndefined();
  });

  it('maps hint, menu, help and sound keys', () => {
    expect(keyCommand('KeyH')).toBe('hint');
    expect(keyCommand('Escape')).toBe('menu');
    expect(keyCommand('Slash')).toBe('help');
    expect(keyCommand('KeyM')).toBe('sound');
  });

  it('turns long drags into swipes and short ones into taps', () => {
    expect(swipeDirection(40, 5)).toBe('right');
    expect(swipeDirection(-40, 10)).toBe('left');
    expect(swipeDirection(3, -50)).toBe('up');
    expect(swipeDirection(0, 30)).toBe('down');
    expect(swipeDirection(10, 10)).toBeUndefined();
  });

  it('taps on adjacent tiles move, on the player wait, elsewhere nothing', () => {
    const p = { x: 3, y: 3 };
    expect(tapAction(p, { x: 4, y: 3 })).toBe('right');
    expect(tapAction(p, { x: 2, y: 3 })).toBe('left');
    expect(tapAction(p, { x: 3, y: 2 })).toBe('up');
    expect(tapAction(p, { x: 3, y: 4 })).toBe('down');
    expect(tapAction(p, p)).toBe('wait');
    expect(tapAction(p, { x: 4, y: 4 })).toBeUndefined();
    expect(tapAction(p, { x: 5, y: 3 })).toBeUndefined();
  });
});
