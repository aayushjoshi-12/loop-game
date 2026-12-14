import { describe, expect, it } from 'vitest';
import { emptyDaily, recordDaily } from './daily';
import {
  emptyProgress,
  isUnlocked,
  parseProgress,
  recordSolve,
  starsFor,
  withDaily,
} from './progress';

describe('stars', () => {
  it('gives 3/2/1/0 stars at par, par+1, par+2, worse', () => {
    expect(starsFor(2, 2)).toBe(3);
    expect(starsFor(3, 2)).toBe(2);
    expect(starsFor(4, 2)).toBe(1);
    expect(starsFor(5, 2)).toBe(0);
    expect(starsFor(1, 2)).toBe(3); // beating par still caps at 3
    expect(starsFor(9, undefined)).toBe(3);
  });
});

describe('progress', () => {
  it('keeps the best loop count', () => {
    let p = recordSolve(emptyProgress(), 'r1', 4);
    p = recordSolve(p, 'r1', 2);
    expect(recordSolve(p, 'r1', 3)).toBe(p);
    expect(p.rooms['r1']).toEqual({ bestLoops: 2 });
  });

  it('unlocks a room once the previous one is solved', () => {
    const order = ['r1', 'r2', 'r3'];
    const p = recordSolve(emptyProgress(), 'r1', 2);
    expect(isUnlocked(order, 0, emptyProgress())).toBe(true);
    expect(isUnlocked(order, 1, emptyProgress())).toBe(false);
    expect(isUnlocked(order, 1, p)).toBe(true);
    expect(isUnlocked(order, 2, p)).toBe(false);
  });

  it('round-trips through JSON and rejects junk or other versions', () => {
    const p = recordSolve(emptyProgress(), 'r1', 2);
    expect(parseProgress(JSON.stringify(p))).toEqual(p);
    expect(parseProgress(null)).toEqual(emptyProgress());
    expect(parseProgress('{not json')).toEqual(emptyProgress());
    expect(parseProgress('{"version":99,"rooms":{}}')).toEqual(emptyProgress());
  });

  it('migrates version 1 saves and keeps daily progress in version 2', () => {
    expect(
      parseProgress('{"version":1,"rooms":{"a":{"bestLoops":-1},"b":{"bestLoops":3}}}'),
    ).toEqual({
      version: 2,
      rooms: { b: { bestLoops: 3 } },
      daily: { streak: 0, bestStreak: 0, results: {} },
    });
    const p = withDaily(emptyProgress(), recordDaily(emptyDaily(), 20801, 2));
    expect(parseProgress(JSON.stringify(p))).toEqual(p);
    const junk = '{"version":2,"rooms":{},"daily":{"streak":"x","results":{"bad":1,"5":0}}}';
    expect(parseProgress(junk).daily).toEqual({ streak: 0, bestStreak: 0, results: {} });
  });
});
