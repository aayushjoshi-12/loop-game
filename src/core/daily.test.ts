import { describe, expect, it } from 'vitest';
import {
  currentStreak,
  DAILY_EPOCH_DAY,
  dailyIndex,
  dailyNumber,
  emptyDaily,
  MS_PER_DAY,
  recordDaily,
} from './daily';

const D = DAILY_EPOCH_DAY;

describe('daily loop', () => {
  it('starts at Loop #1 on 2026-12-14 UTC', () => {
    expect(Math.floor(Date.UTC(2026, 11, 14) / MS_PER_DAY)).toBe(D);
    expect(dailyNumber(D)).toBe(1);
    expect(dailyNumber(D + 211)).toBe(212);
  });

  it('cycles through the fixed list, the same for everyone', () => {
    expect([0, 1, 2, 3, 4].map((i) => dailyIndex(D + i, 3))).toEqual([0, 1, 2, 0, 1]);
    expect(dailyIndex(D - 1, 3)).toBe(2);
  });

  it('grows the streak on consecutive days and survives one missed day', () => {
    let d = recordDaily(emptyDaily(), D, 3);
    d = recordDaily(d, D + 1, 2);
    expect(d.streak).toBe(2);
    d = recordDaily(d, D + 3, 2); // missed D+2
    expect(d.streak).toBe(3);
    expect(currentStreak(d, D + 5)).toBe(3);
    expect(currentStreak(d, D + 6)).toBe(0);
    d = recordDaily(d, D + 6, 4); // missed two days
    expect(d.streak).toBe(1);
    expect(d.bestStreak).toBe(3);
  });

  it('keeps the best result when a day is replayed, without changing the streak', () => {
    let d = recordDaily(emptyDaily(), D, 3);
    d = recordDaily(d, D, 2);
    expect(d.results[String(D)]).toBe(2);
    expect(d.streak).toBe(1);
    expect(recordDaily(d, D, 5).results[String(D)]).toBe(2);
  });
});
