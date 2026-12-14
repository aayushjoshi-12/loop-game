/** Stars for a result: 3 at par, 2 at par+1, 1 at par+2, else 0. Unknown par counts as 3. */
export function starsFor(loops: number, par: number | undefined): number {
  if (par === undefined) return 3;
  return Math.max(0, Math.min(3, 3 - (loops - par)));
}

import { emptyDaily, type DailyProgress } from './daily';

export const PROGRESS_VERSION = 2;

export interface RoomProgress {
  readonly bestLoops: number;
}

/** Saved player progress. Stored with a version number so later formats can migrate. */
export interface Progress {
  readonly version: typeof PROGRESS_VERSION;
  readonly rooms: Readonly<Record<string, RoomProgress>>;
  readonly daily: DailyProgress;
}

export const emptyProgress = (): Progress => ({
  version: PROGRESS_VERSION,
  rooms: {},
  daily: emptyDaily(),
});

/** Record a solve, keeping the best (lowest) loop count. */
export function recordSolve(progress: Progress, roomId: string, loops: number): Progress {
  const prev = progress.rooms[roomId];
  if (prev && prev.bestLoops <= loops) return progress;
  return { ...progress, rooms: { ...progress.rooms, [roomId]: { bestLoops: loops } } };
}

/** Room `index` in campaign order is open once the room before it is solved. */
export function isUnlocked(order: readonly string[], index: number, progress: Progress): boolean {
  if (index <= 0) return true;
  const prev = order[index - 1];
  return prev !== undefined && progress.rooms[prev] !== undefined;
}

const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0;

/**
 * Parse stored JSON into Progress. Version 1 saves (rooms only) migrate to version 2 (adds daily).
 * Anything unreadable or from an unknown version starts fresh.
 */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return emptyProgress();
  try {
    const data = JSON.parse(raw) as { version?: unknown; rooms?: unknown; daily?: unknown };
    if (
      (data.version !== 1 && data.version !== 2) ||
      typeof data.rooms !== 'object' ||
      !data.rooms
    ) {
      return emptyProgress();
    }
    const rooms: Record<string, RoomProgress> = {};
    for (const [id, r] of Object.entries(data.rooms as Record<string, { bestLoops?: unknown }>)) {
      if (isCount(r?.bestLoops)) rooms[id] = { bestLoops: r.bestLoops };
    }
    return {
      version: PROGRESS_VERSION,
      rooms,
      daily: parseDaily(data.version === 2 ? data.daily : undefined),
    };
  } catch {
    return emptyProgress();
  }
}

function parseDaily(raw: unknown): DailyProgress {
  if (typeof raw !== 'object' || !raw) return emptyDaily();
  const d = raw as Record<string, unknown>;
  const results: Record<string, number> = {};
  if (typeof d['results'] === 'object' && d['results']) {
    for (const [day, loops] of Object.entries(d['results'] as Record<string, unknown>)) {
      if (/^\d+$/.test(day) && isCount(loops)) results[day] = loops;
    }
  }
  const streak = Number.isInteger(d['streak']) ? (d['streak'] as number) : 0;
  const bestStreak = Number.isInteger(d['bestStreak']) ? (d['bestStreak'] as number) : streak;
  const lastDay = Number.isInteger(d['lastDay']) ? (d['lastDay'] as number) : undefined;
  return { ...(lastDay !== undefined ? { lastDay } : {}), streak, bestStreak, results };
}

/** Replace the daily part of the progress. */
export function withDaily(progress: Progress, daily: DailyProgress): Progress {
  return { ...progress, daily };
}
