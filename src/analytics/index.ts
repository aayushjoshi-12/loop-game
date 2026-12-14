import type { AnalyticsEvent, AnalyticsSink, EventRecord } from './events';
import { gameAnalyticsSink } from './gameanalytics';

export type { AnalyticsEvent, AnalyticsSink, EventRecord } from './events';

/** Logs to the console. Default in development. */
export const consoleSink: AnalyticsSink = {
  send: (r) => console.info('[analytics]', r.event.name, r.event),
};

/** Drops everything. Default in production until a provider is chosen. */
export const noopSink: AnalyticsSink = { send: () => undefined };

/** Keeps events in memory. Used by tests and the in-browser debug hook. */
export class MemorySink implements AnalyticsSink {
  readonly records: EventRecord[] = [];
  send(r: EventRecord): void {
    this.records.push(r);
  }
}

export class Analytics {
  private readonly started: number;
  readonly session: string;

  constructor(
    private sink: AnalyticsSink,
    private readonly now: () => number,
    session: string,
  ) {
    this.started = now();
    this.session = session;
  }

  setSink(sink: AnalyticsSink): void {
    this.sink = sink;
  }

  /** Seconds since the session started, rounded. */
  elapsed(): number {
    return Math.round((this.now() - this.started) / 1000);
  }

  track(event: AnalyticsEvent): void {
    this.sink.send({ event, t: Math.round(this.now() - this.started), session: this.session });
  }

  flush(): void {
    this.sink.flush?.();
  }
}

function randomId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `s-${Math.random().toString(36).slice(2)}`;
}

/**
 * The app-wide instance. Events are buffered until `configureAnalytics` runs (after the
 * first-launch age question), then replayed into the chosen sink.
 */
const buffer = new MemorySink();
export const analytics = new Analytics(buffer, () => performance.now(), randomId());

/**
 * Pick the sink: console in development; GameAnalytics in production when keys are configured
 * and the player is not in child-safe mode; otherwise nothing is sent.
 */
export function configureAnalytics(opts: { childSafe: boolean }): void {
  const gameKey = import.meta.env['VITE_GA_GAME_KEY'] as string | undefined;
  const secretKey = import.meta.env['VITE_GA_SECRET_KEY'] as string | undefined;
  let sink: AnalyticsSink = noopSink;
  if (import.meta.env.DEV) sink = consoleSink;
  else if (!opts.childSafe && gameKey && secretKey) {
    sink = gameAnalyticsSink(gameKey, secretKey, import.meta.env['VITE_BUILD'] ?? 'web');
  }
  analytics.setSink(sink);
  buffer.records.splice(0).forEach((r) => sink.send(r));
}
