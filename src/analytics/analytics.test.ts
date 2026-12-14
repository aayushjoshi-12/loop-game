import { describe, expect, it } from 'vitest';
import { Analytics, MemorySink } from './index';

describe('analytics', () => {
  it('stamps events with session id and elapsed ms', () => {
    let now = 1000;
    const sink = new MemorySink();
    const a = new Analytics(sink, () => now, 'sess');
    a.track({ name: 'session_start' });
    now = 3600;
    a.track({ name: 'room_start', room: 'room-001' });
    expect(sink.records).toEqual([
      { event: { name: 'session_start' }, t: 0, session: 'sess' },
      { event: { name: 'room_start', room: 'room-001' }, t: 2600, session: 'sess' },
    ]);
    expect(a.elapsed()).toBe(3);
  });

  it('can swap sinks', () => {
    const one = new MemorySink();
    const two = new MemorySink();
    const a = new Analytics(one, () => 0, 's');
    a.track({ name: 'session_start' });
    a.setSink(two);
    a.track({ name: 'session_end', seconds: 0 });
    expect(one.records).toHaveLength(1);
    expect(two.records).toHaveLength(1);
  });
});
