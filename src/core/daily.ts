/**
 * Daily Loop: one room per UTC day, the same for everyone. Core never reads the clock: callers
 * pass the UTC day number (days since 1970-01-01).
 */

/** UTC day of Loop #1 (2026-12-14). */
export const DAILY_EPOCH_DAY = 20801;

export const MS_PER_DAY = 86_400_000;

/** The public number of the daily for a UTC day: "Loop #212". */
export function dailyNumber(day: number): number {
  return day - DAILY_EPOCH_DAY + 1;
}

/** Index into the fixed daily list for a UTC day. Cycles through the list. */
export function dailyIndex(day: number, count: number): number {
  if (count <= 0) return 0;
  const n = day - DAILY_EPOCH_DAY;
  return ((n % count) + count) % count;
}

export interface DailyProgress {
  /** UTC day of the most recent solved daily. */
  readonly lastDay?: number;
  /** Consecutive dailies solved, allowing one missed day between them. */
  readonly streak: number;
  readonly bestStreak: number;
  /** Best loop count per UTC day. */
  readonly results: Readonly<Record<string, number>>;
}

export const emptyDaily = (): DailyProgress => ({ streak: 0, bestStreak: 0, results: {} });

/**
 * Record a solved daily. The streak grows when the previous solve was 1 or 2 days earlier (one
 * missed day is forgiven), and restarts at 1 after a longer gap. Replays of a day keep the best.
 */
export function recordDaily(d: DailyProgress, day: number, loops: number): DailyProgress {
  const key = String(day);
  const prev = d.results[key];
  const results = { ...d.results, [key]: prev === undefined ? loops : Math.min(prev, loops) };
  if (prev !== undefined) return { ...d, results };
  let streak = 1;
  if (d.lastDay !== undefined) {
    const gap = day - d.lastDay;
    if (gap <= 0) return { ...d, results }; // an older day solved late: no streak change
    if (gap <= 2) streak = d.streak + 1;
  }
  return { lastDay: day, streak, bestStreak: Math.max(d.bestStreak, streak), results };
}

/** The streak as shown today: still alive if the last solve was at most 2 days ago. */
export function currentStreak(d: DailyProgress, today: number): number {
  if (d.lastDay === undefined) return 0;
  return today - d.lastDay <= 2 ? d.streak : 0;
}
