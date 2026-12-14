/** Stars for a result: 3 at par, 2 at par+1, 1 at par+2, else 0. Unknown par counts as 3. */
export function starsFor(loops: number, par: number | undefined): number {
  if (par === undefined) return 3;
  return Math.max(0, Math.min(3, 3 - (loops - par)));
}

export const PROGRESS_VERSION = 1;

export interface RoomProgress {
  readonly bestLoops: number;
}

/** Saved player progress. Stored with a version number so later formats can migrate. */
export interface Progress {
  readonly version: typeof PROGRESS_VERSION;
  readonly rooms: Readonly<Record<string, RoomProgress>>;
}

export const emptyProgress = (): Progress => ({ version: PROGRESS_VERSION, rooms: {} });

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

/** Parse stored JSON into Progress; anything unreadable or from another version starts fresh. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return emptyProgress();
  try {
    const data = JSON.parse(raw) as Partial<Progress>;
    if (
      data.version !== PROGRESS_VERSION ||
      typeof data.rooms !== 'object' ||
      data.rooms === null
    ) {
      return emptyProgress();
    }
    const rooms: Record<string, RoomProgress> = {};
    for (const [id, r] of Object.entries(data.rooms)) {
      if (Number.isInteger(r?.bestLoops) && r.bestLoops > 0) rooms[id] = { bestLoops: r.bestLoops };
    }
    return { version: PROGRESS_VERSION, rooms };
  } catch {
    return emptyProgress();
  }
}
