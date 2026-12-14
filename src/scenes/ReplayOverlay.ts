import { replaySegments, type Action, type LoopTrace, type ReplayMode, type Room } from '../core';
import { recordCanvas, pickVideoType } from '../platform/recorder';
import { drawReplayFrame, VIDEO_H, VIDEO_W, videoLayout } from '../render/replay/drawFrame';
import { buildTimeline, type Timeline } from '../render/replay/timeline';

const ICONS = {
  all: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><circle cx="18" cy="12" r="3" fill="#fff"/></svg>',
  failThenFix:
    '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="3" fill="#fff"/><path d="M10 12h5m-2-3 3 3-3 3" stroke="#c8d0e0" stroke-width="2" fill="none"/><circle cx="20" cy="12" r="2.5"/></svg>',
  record: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="#ff5a5a"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M12 4v11m-5-5 5 5 5-5M5 19h14" stroke="#c8d0e0" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  share:
    '<svg viewBox="0 0 24 24"><path d="M12 15V4m-4 4 4-4 4 4M6 12v7h12v-7" stroke="#c8d0e0" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  close:
    '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="#c8d0e0" stroke-width="2.4" stroke-linecap="round"/></svg>',
};

const CSS = `
.lp-replay{position:fixed;inset:0;background:rgba(20,22,28,.92);display:flex;flex-direction:column;
  align-items:center;justify-content:center;gap:14px;z-index:20;touch-action:none}
.lp-replay canvas{height:min(72vh,150vw);width:auto;aspect-ratio:9/16;border-radius:14px;
  box-shadow:0 8px 40px rgba(0,0,0,.5)}
.lp-row{display:flex;gap:14px;align-items:center}
.lp-btn{width:56px;height:56px;border-radius:50%;border:0;background:#2b3040;display:grid;place-items:center;
  cursor:pointer;padding:0}
.lp-btn svg{width:28px;height:28px;fill:#6ec6ff}
.lp-btn[aria-pressed=true]{outline:3px solid #7cffb2}
.lp-btn:disabled{opacity:.35;cursor:default}
.lp-btn[hidden]{display:none}
.lp-bar{width:min(60vw,320px);height:6px;border-radius:3px;background:#2b3040;overflow:hidden}
.lp-bar>div{height:100%;width:0;background:#7cffb2}
`;

/**
 * Full-screen DOM overlay that previews and records a replay video of a solved room.
 * The video is re-simulated from the recorded inputs by core.replaySegments.
 */
export class ReplayOverlay {
  private readonly el: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private mode: ReplayMode;
  private segments: LoopTrace[] = [];
  private tl!: Timeline;
  private raf = 0;
  private recording = false;
  private video: { blob: Blob; ext: string } | undefined;

  constructor(
    private readonly room: Room,
    private readonly ghosts: readonly (readonly Action[])[],
    private readonly final: readonly Action[],
    private readonly onClose: () => void,
  ) {
    this.mode = 'all';
    if (!document.getElementById('lp-replay-css')) {
      const style = document.createElement('style');
      style.id = 'lp-replay-css';
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    this.el = document.createElement('div');
    this.el.className = 'lp-replay';
    this.canvas = document.createElement('canvas');
    this.canvas.width = VIDEO_W;
    this.canvas.height = VIDEO_H;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.el.innerHTML = `
      <div class="lp-row" data-modes>
        <button class="lp-btn" data-mode="all" aria-label="All loops together">${ICONS.all}</button>
        <button class="lp-btn" data-mode="failThenFix" aria-label="Fail, then fix">${ICONS.failThenFix}</button>
      </div>`;
    this.el.appendChild(this.canvas);
    const controls = document.createElement('div');
    controls.innerHTML = `
      <div class="lp-row">
        <button class="lp-btn" data-act="close" aria-label="Close">${ICONS.close}</button>
        <button class="lp-btn" data-act="record" aria-label="Record video">${ICONS.record}</button>
        <button class="lp-btn" data-act="save" aria-label="Save video" disabled>${ICONS.save}</button>
        <button class="lp-btn" data-act="share" aria-label="Share video" disabled hidden>${ICONS.share}</button>
      </div>
      <div class="lp-bar"><div></div></div>`;
    this.el.appendChild(controls);
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
    document.body.appendChild(this.el);
    if (!pickVideoType()) this.button('record').disabled = true;
    if (ghosts.length === 0) this.modeButton('failThenFix').disabled = true;
    this.setMode(this.mode);
  }

  /** The finished recording, if any (for tests). */
  get result(): { blob: Blob; ext: string } | undefined {
    return this.video;
  }

  close(): void {
    cancelAnimationFrame(this.raf);
    this.el.remove();
    this.onClose();
  }

  private button(act: string): HTMLButtonElement {
    return this.el.querySelector(`[data-act="${act}"]`) as HTMLButtonElement;
  }

  private modeButton(mode: ReplayMode): HTMLButtonElement {
    return this.el.querySelector(`[data-mode="${mode}"]`) as HTMLButtonElement;
  }

  private setMode(mode: ReplayMode): void {
    this.mode = mode;
    this.segments = replaySegments(this.room, this.ghosts, this.final, mode);
    this.tl = buildTimeline(this.segments.map((s) => s.length - 1));
    for (const m of ['all', 'failThenFix'] as const) {
      this.modeButton(m).setAttribute('aria-pressed', String(m === mode));
    }
    this.video = undefined;
    this.button('save').disabled = true;
    this.button('share').hidden = true;
    this.preview();
  }

  private draw(ms: number): void {
    drawReplayFrame(this.ctx, this.room, this.segments, this.tl, ms, videoLayout(this.room));
  }

  /** Loop the replay in the preview until recording starts. */
  private preview(): void {
    cancelAnimationFrame(this.raf);
    const t0 = performance.now();
    const tick = () => {
      if (this.recording) return;
      this.draw((performance.now() - t0) % (this.tl.totalMs + 600));
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private async record(): Promise<void> {
    if (this.recording) return;
    this.recording = true;
    cancelAnimationFrame(this.raf);
    const bar = this.el.querySelector('.lp-bar > div') as HTMLDivElement;
    this.el.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      this.video = await recordCanvas(
        this.canvas,
        this.tl.totalMs,
        (ms) => this.draw(ms),
        (f) => {
          bar.style.width = `${Math.round(f * 100)}%`;
        },
      );
    } finally {
      this.recording = false;
      this.el.querySelectorAll('button').forEach((b) => (b.disabled = false));
      if (this.ghosts.length === 0) this.modeButton('failThenFix').disabled = true;
      this.button('save').disabled = !this.video;
      const file = this.file();
      this.button('share').hidden = !(file && navigator.canShare?.({ files: [file] }));
      this.preview();
    }
  }

  private file(): File | undefined {
    if (!this.video) return undefined;
    return new File([this.video.blob], `loop-${this.room.id}.${this.video.ext}`, {
      type: this.video.blob.type,
    });
  }

  private onClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement).closest('button');
    if (!target || target.disabled) return;
    const mode = target.dataset['mode'] as ReplayMode | undefined;
    if (mode) return this.setMode(mode);
    const act = target.dataset['act'];
    if (act === 'close') this.close();
    else if (act === 'record') void this.record();
    else if (act === 'save') this.save();
    else if (act === 'share') {
      const file = this.file();
      if (file) void navigator.share({ files: [file] }).catch(() => undefined);
    }
  }

  private save(): void {
    const file = this.file();
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
