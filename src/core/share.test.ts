import { describe, expect, it } from 'vitest';
import { loopSquares, shareText } from './share';

describe('share card', () => {
  it('shows one square per loop and no room details', () => {
    expect(loopSquares(1)).toBe('⬜');
    expect(loopSquares(3)).toBe('🟦🟧⬜');
    expect(shareText({ title: 'Loop #212', loops: 3, link: 'https://x/#p' })).toBe(
      'Loop #212 solved in 3 loops\n🟦🟧⬜\nhttps://x/#p',
    );
    expect(shareText({ title: 'Loop #1', loops: 1 })).toBe('Loop #1 solved in 1 loop\n⬜');
  });
});
