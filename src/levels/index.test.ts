import { describe, expect, it } from 'vitest';
import { CAMPAIGN } from './index';

describe('campaign', () => {
  it('lists rooms in file order with ids matching room-NNN', () => {
    expect(CAMPAIGN.length).toBeGreaterThan(0);
    CAMPAIGN.forEach((r, i) => expect(r.id).toBe(`room-${String(i + 1).padStart(3, '0')}`));
  });
});
