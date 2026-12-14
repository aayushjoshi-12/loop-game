/** Video timing for a replay, all in ms. Pure, so it can be unit tested. */
export interface Timeline {
  readonly segments: readonly number[]; // steps per segment
  readonly stepMs: number;
  readonly introMs: number;
  readonly gapMs: number;
  readonly outroMs: number;
  readonly totalMs: number;
}

export type FramePos =
  | { kind: 'intro'; segment: number; t: number }
  | { kind: 'step'; segment: number; step: number; t: number }
  | { kind: 'gap'; segment: number; t: number }
  | { kind: 'outro'; segment: number; t: number };

export const TARGET_MS = 15000;

/** Fit all steps into about 15 s, with steps between 110 and 320 ms each. */
export function buildTimeline(segments: readonly number[], target = TARGET_MS): Timeline {
  const introMs = 700;
  const gapMs = 600;
  const outroMs = 1800;
  const holds = introMs * segments.length + gapMs * (segments.length - 1) + outroMs;
  const steps = Math.max(
    1,
    segments.reduce((a, b) => a + b, 0),
  );
  const stepMs = Math.max(110, Math.min(320, Math.floor((target - holds) / steps)));
  return { segments, stepMs, introMs, gapMs, outroMs, totalMs: holds + steps * stepMs };
}

/** Where in the replay `ms` falls. `t` is progress 0..1 inside that phase. */
export function frameAt(tl: Timeline, ms: number): FramePos {
  let rest = Math.max(0, ms);
  const last = tl.segments.length - 1;
  for (let segment = 0; segment <= last; segment++) {
    if (rest < tl.introMs) return { kind: 'intro', segment, t: rest / tl.introMs };
    rest -= tl.introMs;
    const n = tl.segments[segment] ?? 0;
    if (rest < n * tl.stepMs) {
      const step = Math.floor(rest / tl.stepMs);
      return { kind: 'step', segment, step, t: (rest - step * tl.stepMs) / tl.stepMs };
    }
    rest -= n * tl.stepMs;
    if (segment < last) {
      if (rest < tl.gapMs) return { kind: 'gap', segment, t: rest / tl.gapMs };
      rest -= tl.gapMs;
    }
  }
  return { kind: 'outro', segment: last, t: Math.min(1, rest / tl.outroMs) };
}
