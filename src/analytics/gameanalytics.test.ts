import { describe, expect, it } from 'vitest';
import { toGameAnalytics } from './gameanalytics';

describe('GameAnalytics mapping', () => {
  it('maps rooms to progression events and details to design events', () => {
    expect(toGameAnalytics({ name: 'room_start', room: 'room-001' })).toEqual([
      { kind: 'progression', status: 'Start', p1: 'room-001' },
    ]);
    const done = toGameAnalytics({
      name: 'room_complete',
      room: 'daily-003',
      loops: 2,
      steps: 20,
      par: 2,
      seconds: 41,
    });
    expect(done[0]).toEqual({ kind: 'progression', status: 'Complete', p1: 'daily-003', score: 2 });
    expect(done.map((c) => (c.kind === 'design' ? c.id : c.kind))).toEqual([
      'progression',
      'room:loops:daily-003',
      'room:steps:daily-003',
      'room:seconds:daily-003',
    ]);
    expect(
      toGameAnalytics({ name: 'room_quit', room: 'r', loops: 3, steps: 9, seconds: 5 })[0],
    ).toMatchObject({
      status: 'Fail',
    });
    expect(toGameAnalytics({ name: 'session_end', seconds: 3 })).toEqual([{ kind: 'endSession' }]);
    expect(toGameAnalytics({ name: 'session_start' })).toEqual([]);
  });

  it('cleans ids to the characters GameAnalytics accepts', () => {
    const [c] = toGameAnalytics({ name: 'undo', room: 'room/1:x', loop: 1, step: 2 });
    expect(c).toEqual({ kind: 'design', id: 'loop:undo:room_1_x', value: 2 });
  });
});
