import { MS_PER_DAY } from '../core';

/** Today's UTC day number (days since 1970-01-01). The only clock read for the Daily Loop. */
export function todayUtc(): number {
  return Math.floor(Date.now() / MS_PER_DAY);
}
