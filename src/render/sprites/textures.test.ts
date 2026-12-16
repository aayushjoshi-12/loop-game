import { describe, expect, it, vi } from 'vitest';
import { CHAPTERS, ELEMENT_CARDS, ENDING, INTRO } from '../../story/script';

// textures.ts registers Phaser textures; only its key list is under test here.
vi.mock('phaser', () => ({ default: {} }));
const { spriteKeys } = await import('./textures');

describe('sprite keys', () => {
  it('has every sprite the story screens ask for', () => {
    const keys = new Set(spriteKeys());
    const wanted = [
      ...CHAPTERS.map((c) => c.sprite),
      ...ELEMENT_CARDS.flatMap((c) => c.sprites),
      ...[...INTRO, ...ENDING].flatMap((p) => p.sprites),
    ];
    for (const k of wanted) expect(keys.has(k), k).toBe(true);
  });
});
