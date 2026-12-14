import type { AnalyticsEvent, AnalyticsSink, EventRecord } from './events';

/** A provider-neutral description of one GameAnalytics call (pure, so it can be tested). */
export type GACall =
  | { kind: 'progression'; status: 'Start' | 'Complete' | 'Fail'; p1: string; score?: number }
  | { kind: 'design'; id: string; value?: number }
  | { kind: 'endSession' };

/** GameAnalytics ids allow letters, digits, space and - _ . ( ) ! ? only. */
const clean = (s: string) => s.replace(/[^A-Za-z0-9 \-_.()!?]/g, '_').slice(0, 64);

/** Map one of our events to GameAnalytics progression and design events. */
export function toGameAnalytics(e: AnalyticsEvent): GACall[] {
  switch (e.name) {
    case 'session_start':
      return []; // GameAnalytics starts a session on initialize
    case 'session_end':
      return [{ kind: 'endSession' }];
    case 'room_start':
      return [{ kind: 'progression', status: 'Start', p1: clean(e.room) }];
    case 'room_complete':
      return [
        { kind: 'progression', status: 'Complete', p1: clean(e.room), score: e.loops },
        { kind: 'design', id: `room:loops:${clean(e.room)}`, value: e.loops },
        { kind: 'design', id: `room:steps:${clean(e.room)}`, value: e.steps },
        { kind: 'design', id: `room:seconds:${clean(e.room)}`, value: e.seconds },
      ];
    case 'room_quit':
      return [
        { kind: 'progression', status: 'Fail', p1: clean(e.room), score: e.loops },
        { kind: 'design', id: `room:quit_seconds:${clean(e.room)}`, value: e.seconds },
      ];
    case 'loop_reset':
      return [{ kind: 'design', id: `loop:reset:${clean(e.room)}`, value: e.loop }];
    case 'undo':
      return [{ kind: 'design', id: `loop:undo:${clean(e.room)}`, value: e.step }];
    case 'restart':
      return [{ kind: 'design', id: `room:restart:${clean(e.room)}`, value: e.loops }];
    case 'hint':
      return [{ kind: 'design', id: `room:hint:${clean(e.room)}`, value: e.loop }];
  }
}

/**
 * Sends events to GameAnalytics. The SDK is loaded lazily (only for adult players with keys
 * configured); events that arrive while it loads are queued.
 */
export function gameAnalyticsSink(
  gameKey: string,
  secretKey: string,
  build: string,
): AnalyticsSink {
  type GA = (typeof import('gameanalytics'))['gameanalytics'];
  let ga: GA | undefined;
  const queue: GACall[] = [];
  const run = (c: GACall) => {
    if (!ga) return;
    const api = ga.GameAnalytics;
    if (c.kind === 'endSession') api.endSession();
    else if (c.kind === 'design') api.addDesignEvent(c.id, c.value);
    else
      api.addProgressionEvent(
        ga.EGAProgressionStatus[c.status],
        c.p1,
        undefined,
        undefined,
        c.score,
      );
  };
  void import('gameanalytics').then(({ gameanalytics }) => {
    ga = gameanalytics;
    ga.GameAnalytics.configureBuild(build);
    ga.GameAnalytics.initialize(gameKey, secretKey);
    queue.splice(0).forEach(run);
  });
  return {
    send(r: EventRecord) {
      const calls = toGameAnalytics(r.event);
      if (ga) calls.forEach(run);
      else queue.push(...calls);
    },
  };
}
