import { describe, expect, it } from 'vitest';
import { parseRoom, playLoops } from '../core';
import { CAMPAIGN, DAILY } from '../levels';
import { solve } from './solver';

describe('campaign rooms', () => {
  it.each(CAMPAIGN.map((r) => [r.id, r] as const))(
    '%s has a stored par that the solver confirms',
    (_id, json) => {
      const room = parseRoom(json);
      expect(room.par).toBeDefined();
      const result = solve(room, { maxLoops: (room.par ?? 0) + 1 });
      expect(result.status).toBe('solved');
      if (result.status === 'solved') expect(result.par).toBe(room.par);
    },
  );

  it.each([...CAMPAIGN, ...DAILY].map((r) => [r.id, r] as const))(
    '%s stores a par solution for the hint ghost that replays to a solve',
    (_id, json) => {
      const room = parseRoom(json);
      expect(room.solution).toHaveLength(room.par ?? -1);
      expect(playLoops(room, room.solution ?? []).solved).toBe(true);
    },
  );
});
