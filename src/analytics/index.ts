import type { AnalyticsEvent, AnalyticsSink, EventRecord } from './events';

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

/** The app-wide instance. Console in dev, no-op in production until a provider is wired. */
export const analytics = new Analytics(
  import.meta.env.DEV ? consoleSink : noopSink,
  () => performance.now(),
  randomId(),
);
