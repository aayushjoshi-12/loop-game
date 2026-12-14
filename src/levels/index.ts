import type { RoomJson } from '../core';

/** Campaign rooms in order: every src/levels/room-NNN.json, sorted by file name. */
const modules = import.meta.glob<RoomJson>('./room-*.json', { eager: true, import: 'default' });

export const CAMPAIGN: readonly RoomJson[] = Object.keys(modules)
  .sort()
  .map((k) => modules[k])
  .filter((r): r is RoomJson => r !== undefined);
