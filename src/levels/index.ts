import type { RoomJson } from '../core';
import { DAILY } from './daily';

export { DAILY } from './daily';

/** Campaign rooms in order: every src/levels/room-NNN.json, sorted by file name. */
const modules = import.meta.glob<RoomJson>('./room-*.json', { eager: true, import: 'default' });

export const CAMPAIGN: readonly RoomJson[] = Object.keys(modules)
  .sort()
  .map((k) => modules[k])
  .filter((r): r is RoomJson => r !== undefined);

/** Any shipped room by id (campaign or daily). */
export function findRoom(id: string): RoomJson | undefined {
  return CAMPAIGN.find((r) => r.id === id) ?? DAILY.find((r) => r.id === id);
}
