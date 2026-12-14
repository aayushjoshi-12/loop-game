/** Playtest analytics events (milestone 4). No personal data: ids are random per install. */
export type AnalyticsEvent =
  | { name: 'session_start' }
  | { name: 'session_end'; seconds: number }
  | { name: 'room_start'; room: string }
  | {
      name: 'room_complete';
      room: string;
      loops: number;
      steps: number;
      par: number | undefined;
      seconds: number;
    }
  | { name: 'room_quit'; room: string; loops: number; steps: number; seconds: number }
  | { name: 'loop_reset'; room: string; loop: number }
  | { name: 'undo'; room: string; loop: number; step: number }
  | { name: 'restart'; room: string; loops: number }
  | { name: 'hint'; room: string; loop: number };

export interface EventRecord {
  readonly event: AnalyticsEvent;
  /** Milliseconds since the session started. */
  readonly t: number;
  readonly session: string;
}

/** Where events go. Production providers (GameAnalytics, Firebase) implement this. */
export interface AnalyticsSink {
  send(record: EventRecord): void;
  flush?(): void;
}
