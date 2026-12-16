/**
 * Tiny synthesised sound effects (Web Audio, no files). The context starts on the first user
 * gesture, as browsers require.
 */
let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let enabled = true;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
}

export function soundEnabled(): boolean {
  return enabled;
}

const unlockListeners: (() => void)[] = [];

/** The shared context and master bus, once audio has been unlocked. */
export function audio(): { ctx: AudioContext; master: GainNode } | undefined {
  return ctx && master ? { ctx, master } : undefined;
}

/** Run `fn` once audio is unlocked (immediately if it already is). */
export function onAudioUnlock(fn: () => void): void {
  if (ctx) fn();
  else unlockListeners.push(fn);
}

/** Call from any input handler: creates/resumes the audio context. */
export function unlockAudio(): void {
  const first = !ctx;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  if (first) unlockListeners.splice(0).forEach((f) => f());
}

function tone(
  freq: number,
  dur: number,
  opts: { type?: OscillatorType; to?: number; delay?: number; vol?: number } = {},
): void {
  if (!enabled || !ctx || !master) return;
  const t = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type ?? 'square';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to !== undefined) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(opts.vol ?? 0.25, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, opts: { delay?: number; vol?: number; lowpass?: number } = {}): void {
  if (!enabled || !ctx || !master) return;
  const t = ctx.currentTime + (opts.delay ?? 0);
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = opts.lowpass ?? 1200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(opts.vol ?? 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  step: () => tone(220, 0.05, { type: 'triangle', vol: 0.18 }),
  wait: () => tone(330, 0.04, { type: 'triangle', vol: 0.1 }),
  bump: () => {
    tone(90, 0.12, { type: 'square', to: 60, vol: 0.2 });
    noise(0.06, { vol: 0.15, lowpass: 500 });
  },
  push: () => noise(0.14, { vol: 0.35, lowpass: 700 }),
  plate: () => tone(660, 0.06, { type: 'square', vol: 0.12 }),
  door: (open: boolean) =>
    tone(open ? 300 : 500, 0.16, { type: 'sawtooth', to: open ? 600 : 250, vol: 0.12 }),
  rewind: () => {
    tone(900, 0.5, { type: 'sawtooth', to: 120, vol: 0.12 });
    noise(0.5, { vol: 0.12, lowpass: 3000 });
  },
  click: () => tone(880, 0.03, { type: 'square', vol: 0.1 }),
  ding: () => {
    tone(1318.5, 0.6, { type: 'sine', vol: 0.3 });
    tone(1046.5, 0.8, { type: 'sine', vol: 0.3, delay: 0.25 });
  },
  win: (stars: number) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.slice(0, 1 + Math.max(1, stars)).forEach((f, i) => {
      tone(f, 0.18, { type: 'square', vol: 0.15, delay: i * 0.1 });
    });
  },
  laser: () => tone(1500, 0.08, { type: 'sawtooth', to: 900, vol: 0.06 }),
};
