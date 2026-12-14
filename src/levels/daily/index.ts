import type { RoomJson } from '../../core';

/** The fixed Daily Loop list: every src/levels/daily/daily-NNN.json, sorted by file name. */
const modules = import.meta.glob<RoomJson>('./daily-*.json', { eager: true, import: 'default' });

export const DAILY: readonly RoomJson[] = Object.keys(modules)
  .sort()
  .map((k) => modules[k])
  .filter((r): r is RoomJson => r !== undefined);
