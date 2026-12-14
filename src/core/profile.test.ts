import { describe, expect, it } from 'vitest';
import { defaultProfile, isChildSafe, parseProfile } from './profile';

describe('profile', () => {
  it('is child-safe unless certainly 16 or older', () => {
    expect(isChildSafe(undefined, 2026)).toBe(true);
    expect(isChildSafe(2010, 2026)).toBe(true); // 15 or 16: assume 15
    expect(isChildSafe(2009, 2026)).toBe(false); // at least 16
    expect(isChildSafe(1990, 2026)).toBe(false);
  });

  it('round-trips and rejects junk', () => {
    const p = { ...defaultProfile(), birthYear: 1995, palette: 'neon', trail: true };
    expect(parseProfile(JSON.stringify(p))).toEqual(p);
    expect(parseProfile('nope')).toEqual(defaultProfile());
    expect(parseProfile('{"version":1,"birthYear":"x","trail":1}')).toEqual(defaultProfile());
  });
});
