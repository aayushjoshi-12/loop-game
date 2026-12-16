/**
 * "Clocking Out", Loop's original soundtrack: a retro chiptune funk groove synthesised live with
 * Web Audio (no audio files). E Dorian, 104 BPM, swung 16ths.
 *
 * Song: A A B A' (four bars each, then loops). A = Em7 | A7 vamp, B = Cmaj7 Bm7 Am7 D7 bridge
 * with the lead hook, A' ends in a snare fill. Rooms play it through a low-pass filter (lo-fi, so it
 * sits behind your thinking); the title screen plays it open with the hook on every section.
 */
import { audio, onAudioUnlock } from './sfx';

const BPM = 104;
const SIXTEENTH = 60 / BPM / 4;
const SWING = 0.022;
const LOOKAHEAD = 0.12;

type Section = 'A' | 'B' | 'F';
const SONG: readonly Section[] = ['A', 'A', 'B', 'F'];

interface Bar {
  /** [step, midi] bass hits (1 sixteenth long unless the next hit is further away). */
  readonly bass: readonly (readonly [number, number])[];
  readonly chord: readonly number[];
}

const EM7: Bar = {
  bass: [
    [0, 40],
    [2, 40],
    [3, 52],
    [6, 40],
    [8, 43],
    [10, 45],
    [11, 47],
    [14, 50],
  ],
  chord: [59, 62, 64, 67],
};
const A7: Bar = {
  bass: [
    [0, 45],
    [3, 57],
    [6, 45],
    [8, 49],
    [10, 52],
    [11, 55],
    [14, 57],
  ],
  chord: [61, 64, 67, 69],
};
const CMAJ7: Bar = {
  bass: [
    [0, 36],
    [3, 48],
    [6, 36],
    [8, 43],
    [10, 47],
    [14, 48],
  ],
  chord: [60, 64, 67, 71],
};
const BM7: Bar = {
  bass: [
    [0, 35],
    [3, 47],
    [6, 35],
    [8, 38],
    [10, 42],
    [14, 45],
  ],
  chord: [59, 62, 66, 69],
};
const AM7: Bar = {
  bass: [
    [0, 33],
    [3, 45],
    [6, 33],
    [8, 36],
    [10, 40],
    [14, 43],
  ],
  chord: [60, 64, 67, 69],
};
const D7: Bar = {
  bass: [
    [0, 38],
    [3, 50],
    [6, 38],
    [8, 42],
    [10, 45],
    [11, 48],
    [14, 50],
  ],
  chord: [60, 62, 66, 69],
};

const BARS: Record<Section, readonly Bar[]> = {
  A: [EM7, A7, EM7, A7],
  B: [CMAJ7, BM7, AM7, D7],
  F: [EM7, A7, EM7, A7],
};

/** Lead hook, [bar, step, midi, length in 16ths]. E minor pentatonic. */
const HOOK: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 76, 2],
  [0, 2, 79, 2],
  [0, 4, 81, 3],
  [0, 8, 79, 1],
  [0, 10, 76, 2],
  [0, 14, 74, 2],
  [1, 0, 76, 4],
  [1, 6, 71, 2],
  [1, 8, 74, 2],
  [1, 12, 76, 4],
  [2, 0, 79, 2],
  [2, 2, 81, 2],
  [2, 4, 83, 4],
  [2, 10, 81, 2],
  [2, 12, 79, 2],
  [2, 14, 76, 2],
  [3, 0, 74, 3],
  [3, 4, 76, 6],
  [3, 12, 71, 2],
  [3, 14, 74, 2],
];

/** Answer phrase for the A sections on the title screen. */
const RIFF: readonly (readonly [number, number, number, number])[] = [
  [1, 10, 71, 1],
  [1, 11, 74, 1],
  [1, 12, 76, 2],
  [1, 14, 79, 2],
  [3, 10, 79, 1],
  [3, 11, 78, 1],
  [3, 12, 76, 2],
  [3, 14, 74, 2],
];

const KICK = [0, 7, 10];
const SNARE = [4, 12];
const STABS = [3, 6, 10, 13];

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export type Mood = 'title' | 'room';

class Music {
  private enabled = true;
  private playing = false;
  private mood: Mood = 'title';
  private bus: GainNode | undefined;
  private filter: BiquadFilterNode | undefined;
  private echo: GainNode | undefined;
  private noise: AudioBuffer | undefined;
  private pulse: PeriodicWave | undefined;
  private timer: number | undefined;
  private nextTime = 0;
  /** Global 16th-note counter. */
  private step = 0;

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (on) this.start();
    else this.stop();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /** Start (once audio is unlocked by a user gesture). */
  start(): void {
    if (!this.enabled) return;
    onAudioUnlock(() => this.begin());
  }

  stop(): void {
    this.playing = false;
    window.clearInterval(this.timer);
    this.timer = undefined;
    const a = audio();
    if (a && this.bus) {
      this.bus.gain.cancelScheduledValues(a.ctx.currentTime);
      this.bus.gain.setTargetAtTime(0, a.ctx.currentTime, 0.08);
    }
  }

  /** Title: bright with the hook throughout. Room: low-passed and calmer. */
  setMood(mood: Mood): void {
    this.mood = mood;
    const a = audio();
    if (a && this.filter) {
      this.filter.frequency.setTargetAtTime(
        mood === 'title' ? 12000 : 1500,
        a.ctx.currentTime,
        0.4,
      );
    }
  }

  /** Tape-stop wobble for the REWIND effect. */
  rewind(): void {
    const a = audio();
    if (!a || !this.filter || !this.bus || !this.playing) return;
    const t = a.ctx.currentTime;
    const f = this.filter.frequency;
    const base = this.mood === 'title' ? 12000 : 1500;
    f.cancelScheduledValues(t);
    f.setValueAtTime(f.value, t);
    f.exponentialRampToValueAtTime(220, t + 0.35);
    f.exponentialRampToValueAtTime(base, t + 0.9);
    const g = this.bus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.25, t + 0.3);
    g.linearRampToValueAtTime(this.level(), t + 0.9);
  }

  private level(): number {
    return this.mood === 'title' ? 0.9 : 0.65;
  }

  private begin(): void {
    const a = audio();
    if (!a || this.playing || !this.enabled) return;
    const { ctx, master } = a;
    if (!this.bus) {
      this.bus = ctx.createGain();
      this.filter = ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.Q.value = 0.7;
      this.bus.connect(this.filter).connect(master);
      // Tape echo for the lead.
      const delay = ctx.createDelay(1);
      delay.delayTime.value = SIXTEENTH * 3;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;
      this.echo = ctx.createGain();
      this.echo.gain.value = 0.35;
      this.echo.connect(delay);
      delay.connect(feedback).connect(delay);
      delay.connect(this.bus);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // 25% pulse wave: the classic chiptune lead.
      const n = 32;
      const real = new Float32Array(n);
      const imag = new Float32Array(n);
      for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
      this.pulse = ctx.createPeriodicWave(real, imag);
    }
    this.filter?.frequency.setValueAtTime(this.mood === 'title' ? 12000 : 1500, ctx.currentTime);
    this.bus.gain.cancelScheduledValues(ctx.currentTime);
    this.bus.gain.setValueAtTime(0, ctx.currentTime);
    this.bus.gain.linearRampToValueAtTime(this.level(), ctx.currentTime + 1.2);
    this.playing = true;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  private schedule(): void {
    const a = audio();
    if (!a || !this.playing) return;
    while (this.nextTime < a.ctx.currentTime + LOOKAHEAD) {
      const swing = this.step % 2 === 1 ? SWING : 0;
      this.play(a.ctx, this.step, this.nextTime + swing);
      this.nextTime += SIXTEENTH;
      this.step++;
    }
  }

  private play(ctx: AudioContext, n: number, t: number): void {
    const inBar = n % 16;
    const barIndex = Math.floor(n / 16);
    const section = SONG[Math.floor(barIndex / 4) % SONG.length] ?? 'A';
    const barInSection = barIndex % 4;
    const bar = BARS[section][barInSection] ?? EM7;
    const fill = section === 'F' && barInSection === 3 && inBar >= 12;

    // Drums.
    if (KICK.includes(inBar)) this.kick(ctx, t);
    if (SNARE.includes(inBar) || fill) this.snare(ctx, t, fill && !SNARE.includes(inBar) ? 0.5 : 1);
    if (!fill) this.hat(ctx, t, inBar === 14, inBar % 4 === 2 ? 1 : 0.55);

    // Bass.
    const hits = bar.bass;
    const hitIdx = hits.findIndex(([s]) => s === inBar);
    const hit = hits[hitIdx];
    if (hit) {
      const next = hits[hitIdx + 1]?.[0] ?? 16;
      const len = Math.min(2, next - inBar) * SIXTEENTH * 0.85;
      const ghost = inBar === 2;
      this.bass(ctx, t, freq(hit[1]), len, ghost ? 0.5 : 1);
    }

    // Chord stabs.
    if (STABS.includes(inBar)) this.stab(ctx, t, bar.chord);

    // Lead: hook in B (always) and on the title screen; answer riff in A on the title.
    const lead = section === 'B' || this.mood === 'title' ? HOOK : [];
    for (const [b, s, m, l] of lead)
      if (b === barInSection && s === inBar && (section === 'B' || section === 'A'))
        this.lead(ctx, t, freq(m), l * SIXTEENTH);
    if (this.mood === 'title' && section !== 'B')
      for (const [b, s, m, l] of RIFF)
        if (b === barInSection && s === inBar) this.lead(ctx, t, freq(m), l * SIXTEENTH, 0.6);
  }

  // ---- instruments ---------------------------------------------------------------------------

  private env(ctx: AudioContext, t: number, peak: number, len: number): GainNode {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    return g;
  }

  private kick(ctx: AudioContext, t: number): void {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = this.env(ctx, t, 0.9, 0.18);
    o.connect(g).connect(this.bus as GainNode);
    o.start(t);
    o.stop(t + 0.2);
  }

  private snare(ctx: AudioContext, t: number, vol: number): void {
    const src = ctx.createBufferSource();
    src.buffer = this.noise ?? null;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const g = this.env(ctx, t, 0.32 * vol, 0.13);
    src
      .connect(hp)
      .connect(g)
      .connect(this.bus as GainNode);
    src.start(t, Math.random() * 0.5, 0.15);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.08);
    const og = this.env(ctx, t, 0.25 * vol, 0.08);
    o.connect(og).connect(this.bus as GainNode);
    o.start(t);
    o.stop(t + 0.1);
  }

  private hat(ctx: AudioContext, t: number, open: boolean, vol: number): void {
    const src = ctx.createBufferSource();
    src.buffer = this.noise ?? null;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7500;
    const len = open ? 0.16 : 0.035;
    const g = this.env(ctx, t, 0.12 * vol, len);
    src
      .connect(hp)
      .connect(g)
      .connect(this.bus as GainNode);
    src.start(t, Math.random() * 0.5, len + 0.02);
  }

  private bass(ctx: AudioContext, t: number, f: number, len: number, vol: number): void {
    const sq = ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.value = f;
    const tri = ctx.createOscillator();
    tri.type = 'triangle';
    tri.frequency.value = f / 2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, t);
    lp.frequency.exponentialRampToValueAtTime(400, t + len);
    const g = this.env(ctx, t, 0.22 * vol, len);
    sq.connect(lp);
    tri.connect(lp);
    lp.connect(g).connect(this.bus as GainNode);
    for (const o of [sq, tri]) {
      o.start(t);
      o.stop(t + len + 0.02);
    }
  }

  private stab(ctx: AudioContext, t: number, chord: readonly number[]): void {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const g = this.env(ctx, t, 0.05, 0.11);
    lp.connect(g).connect(this.bus as GainNode);
    for (const m of chord) {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = freq(m);
      o.connect(lp);
      o.start(t);
      o.stop(t + 0.13);
    }
  }

  private lead(ctx: AudioContext, t: number, f: number, len: number, vol = 1): void {
    const o = ctx.createOscillator();
    if (this.pulse) o.setPeriodicWave(this.pulse);
    o.frequency.value = f;
    // A little vibrato on held notes.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.5;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.25, len));
    lfo.connect(depth).connect(o.frequency);
    const g = ctx.createGain();
    const peak = 0.075 * vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.setValueAtTime(peak, t + len * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    g.connect(this.bus as GainNode);
    if (this.echo) g.connect(this.echo);
    for (const x of [o, lfo]) {
      x.start(t);
      x.stop(t + len + 0.02);
    }
  }
}

/** The one soundtrack player. */
export const music = new Music();
