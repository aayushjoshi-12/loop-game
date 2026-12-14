import { describe, expect, it } from 'vitest';
import { decodeLink, encodeLink, roomFromKey, roomKey, type FriendLink } from './link';
import type { Action } from './types';

const A: Action[] = ['up', 'down', 'left', 'right', 'wait'];

describe('friend links', () => {
  it('maps room ids to short keys and back', () => {
    expect(roomKey('room-012')).toBe('c12');
    expect(roomKey('daily-003')).toBe('d3');
    expect(roomFromKey('c12')).toBe('room-012');
    expect(roomFromKey('d3')).toBe('daily-003');
  });

  it('round-trips loops of different lengths compactly', () => {
    const link: FriendLink = {
      mode: 'beat',
      roomId: 'room-010',
      loops: [
        Array.from({ length: 14 }, (_, i) => A[i % 5] as Action),
        Array.from({ length: 14 }, (_, i) => A[(i * 3) % 5] as Action),
        ['wait', 'down', 'down', 'right'],
      ],
    };
    const s = encodeLink(link);
    expect(s).toMatch(/^1\.b\.c10\.[A-Za-z0-9_-]+$/);
    expect(s.length).toBeLessThan(40);
    expect(decodeLink(s)).toEqual(link);
  });

  it('round-trips finish links and single loops', () => {
    const link: FriendLink = {
      mode: 'finish',
      roomId: 'daily-007',
      loops: [['right', 'right', 'up']],
    };
    expect(decodeLink(encodeLink(link))).toEqual(link);
  });

  it('rejects junk', () => {
    expect(decodeLink('')).toBeUndefined();
    expect(decodeLink('2.b.c1.AAAA')).toBeUndefined();
    expect(decodeLink('1.x.c1.AAAA')).toBeUndefined();
    expect(decodeLink('1.b.c1.!!!!')).toBeUndefined();
    expect(decodeLink('1.b.c1.AA')).toBeUndefined(); // zero loops
    const long = encodeLink({
      mode: 'beat',
      roomId: 'room-001',
      loops: [Array<Action>(30).fill('up')],
    });
    expect(decodeLink(long, 20)).toBeUndefined();
  });
});
