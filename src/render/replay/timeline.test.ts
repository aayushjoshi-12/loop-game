import { describe, expect, it } from 'vitest';
import { buildTimeline, frameAt } from './timeline';

describe('replay timeline', () => {
  it('fits typical replays into about 15 seconds', () => {
    const tl = buildTimeline([14, 14]);
    expect(tl.totalMs).toBeLessThanOrEqual(15000);
    expect(tl.stepMs).toBeGreaterThanOrEqual(110);
    expect(buildTimeline([5]).stepMs).toBe(320); // short rooms play slower, not shorter steps
  });

  it('walks intro, steps, gap, then the next segment and outro', () => {
    const tl = buildTimeline([2, 3]);
    expect(frameAt(tl, 0)).toEqual({ kind: 'intro', segment: 0, t: 0 });
    expect(frameAt(tl, tl.introMs)).toMatchObject({ kind: 'step', segment: 0, step: 0, t: 0 });
    expect(frameAt(tl, tl.introMs + tl.stepMs * 1.5)).toMatchObject({
      kind: 'step',
      segment: 0,
      step: 1,
      t: 0.5,
    });
    expect(frameAt(tl, tl.introMs + tl.stepMs * 2)).toMatchObject({ kind: 'gap', segment: 0 });
    const seg2 = tl.introMs * 2 + tl.stepMs * 2 + tl.gapMs;
    expect(frameAt(tl, seg2)).toMatchObject({ kind: 'step', segment: 1, step: 0 });
    expect(frameAt(tl, tl.totalMs + 50)).toEqual({ kind: 'outro', segment: 1, t: 1 });
  });
});
