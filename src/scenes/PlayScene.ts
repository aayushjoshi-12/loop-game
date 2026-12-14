import Phaser from 'phaser';
import {
  act,
  canUndo,
  isLoopOver,
  loopsUsed,
  newSession,
  nextLoop,
  parseRoom,
  recordSolve,
  restart,
  undo,
  type Action,
  type Room,
  type Session,
} from '../core';
import { analytics } from '../analytics';
import { CAMPAIGN } from '../levels';
import { loadProgress, saveProgress } from '../platform/storage';
import { Controls, type ControlId } from '../render/Controls';
import { HintArrow } from '../render/HintArrow';
import { computeLayout, tileAt, type Layout } from '../render/layout';
import { ResultPanel, type ResultAction } from '../render/ResultPanel';
import { DPR } from '../render/dpr';
import { RoomView } from '../render/RoomView';
import { TIMING } from '../render/theme';
import { ReplayOverlay } from './ReplayOverlay';
import { keyCommand, SWIPE_MIN, swipeDirection, tapAction } from './input';

type Command = Action | 'undo' | 'restart' | 'menu';

const DIRS: Record<Action, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  wait: { x: 0, y: 0 },
};

export interface PlaySceneData {
  /** Index into CAMPAIGN. */
  index?: number;
}

/**
 * Plays one room. Turns input into core actions and animates the result; all rules live in
 * src/core. Commands that arrive mid-animation are queued (latest one wins).
 */
export class PlayScene extends Phaser.Scene {
  private index = 0;
  private room!: Room;
  private result: ResultPanel | undefined;
  private session!: Session;
  private layout!: Layout;
  private view?: RoomView;
  private controls?: Controls;
  private busy = false;
  private queued: Command | undefined;
  private hint: HintArrow | undefined;
  private showHint = false;
  private roomStartedAt = 0;
  /** A quit is reported once per attempt; any new input re-arms it. */
  private quitTracked = false;
  private downAt: { x: number; y: number; inControls: boolean } | undefined;

  constructor() {
    super('play');
  }

  init(data: PlaySceneData): void {
    this.index = Math.max(0, Math.min(CAMPAIGN.length - 1, data.index ?? 0));
    const json = CAMPAIGN[this.index];
    if (!json) throw new Error('no rooms in src/levels');
    this.room = parseRoom(json);
    this.result = undefined;
    this.session = newSession(this.room);
    this.busy = false;
    this.queued = undefined;
    // First room only, until solved once: an animated arrow, no text.
    this.showHint = this.index === 0 && loadProgress().rooms[this.room.id] === undefined;
  }

  create(): void {
    this.build();
    this.roomStartedAt = analytics.elapsed();
    analytics.track({ name: 'room_start', room: this.room.id });
    const onExit = () => this.trackQuit();
    window.addEventListener('pagehide', onExit);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => {
      this.trackQuit();
      window.removeEventListener('pagehide', onExit);
      this.scale.off('resize', this.onResize, this);
    });

    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const cmd = keyCommand(e.code);
      if (!cmd) return;
      e.preventDefault();
      this.command(cmd);
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.downAt = { x: p.x, y: p.y, inControls: p.y >= this.layout.controls.y };
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const down = this.downAt;
      this.downAt = undefined;
      if (!down || down.inControls) return;
      const swipe = swipeDirection(p.x - down.x, p.y - down.y, SWIPE_MIN * DPR);
      if (swipe) {
        this.command(swipe);
        return;
      }
      const tile = tileAt(this.layout, p.x, p.y);
      const action = tile && tapAction(this.session.state.playerPos, tile);
      if (action) this.command(action);
    });
  }

  /** Current session, for debugging and tests in the browser console. */
  get current(): Session {
    return this.session;
  }

  private build(): void {
    this.view?.destroy();
    this.controls?.destroy();
    this.hint?.destroy();
    this.hint = this.showHint ? new HintArrow(this, this.layout0()) : undefined;
    this.result?.destroy();
    this.result = undefined;
    this.layout = computeLayout(
      this.scale.width,
      this.scale.height,
      this.room.width,
      this.room.height,
      DPR,
    );
    this.view = new RoomView(this, this.room, this.layout);
    this.controls = new Controls(this, this.layout, (id: ControlId) => this.command(id));
    void this.view.sync(this.session.state, 0);
    this.hint?.setLayout(this.layout);
    this.updateHint();
    this.refreshControls();
    if (this.session.state.solved) this.showResult();
  }

  private onResize(): void {
    this.tweens.killAll();
    this.build();
    this.busy = false;
  }

  private command(cmd: Command): void {
    if (cmd !== 'menu') this.quitTracked = false;
    if (this.busy) {
      this.queued = cmd;
      return;
    }
    this.busy = true;
    void this.run(cmd).finally(() => {
      this.busy = false;
      this.refreshControls();
      const next = this.queued;
      this.queued = undefined;
      if (next) this.command(next);
    });
  }

  private async run(cmd: Command): Promise<void> {
    const view = this.view;
    if (!view) return;
    if (cmd === 'menu') {
      this.scene.start('menu', { browse: true });
      return;
    }
    if (cmd === 'restart') {
      this.result?.destroy();
      this.result = undefined;
      analytics.track({
        name: 'restart',
        room: this.room.id,
        loops: loopsUsed(this.session.state),
      });
      this.session = restart(this.session);
      await view.loopReset(this.session.state);
      return;
    }
    if (cmd === 'undo') {
      const prev = this.session;
      this.session = undo(this.session);
      if (this.session !== prev) {
        const st = this.session.state;
        analytics.track({ name: 'undo', room: this.room.id, loop: loopsUsed(st), step: st.step });
        await view.sync(st, TIMING.undo);
        this.updateHint();
      }
      return;
    }
    const before = this.session.state;
    const next = act(this.session, cmd);
    if (next === this.session) return;
    this.session = next;
    const s = next.state;
    if (
      cmd !== 'wait' &&
      s.playerPos.x === before.playerPos.x &&
      s.playerPos.y === before.playerPos.y
    ) {
      await view.sync(s);
      await view.bump(DIRS[cmd]);
    } else {
      await view.sync(s);
    }
    this.updateHint();
    if (s.solved) {
      this.refreshControls();
      this.hint?.destroy();
      this.hint = undefined;
      analytics.track({
        name: 'room_complete',
        room: this.room.id,
        loops: loopsUsed(s),
        steps: this.stepsTaken(),
        par: this.room.par,
        seconds: analytics.elapsed() - this.roomStartedAt,
      });
      saveProgress(recordSolve(loadProgress(), this.room.id, loopsUsed(s)));
      await view.celebrate(loopsUsed(s), this.room.par);
      this.showResult();
      return;
    }
    if (isLoopOver(s)) {
      await new Promise((r) => this.time.delayedCall(120, r));
      this.session = nextLoop(this.session);
      analytics.track({
        name: 'loop_reset',
        room: this.room.id,
        loop: loopsUsed(this.session.state),
      });
      await view.loopReset(this.session.state);
      this.updateHint();
    }
  }

  /** Steps played in this room: full finished loops plus the current loop. */
  private stepsTaken(): number {
    const st = this.session.state;
    return st.ghosts.length * this.room.loopLength + st.step;
  }

  private trackQuit(): void {
    const st = this.session.state;
    if (this.quitTracked || st.solved || (st.step === 0 && st.ghosts.length === 0)) return;
    analytics.track({
      name: 'room_quit',
      room: this.room.id,
      loops: loopsUsed(st),
      steps: this.stepsTaken(),
      seconds: analytics.elapsed() - this.roomStartedAt,
    });
    this.quitTracked = true;
  }

  /** Hint target: loop 1 points at the first plate, later loops at the exit. Hidden once there. */
  private updateHint(): void {
    if (!this.hint) return;
    const st = this.session.state;
    const plate = this.room.plates[0]?.pos;
    const target = st.ghosts.length === 0 && plate ? plate : this.room.exit;
    const there = st.playerPos.x === target.x && st.playerPos.y === target.y;
    this.hint.pointAt(there || st.solved ? undefined : target);
  }

  private layout0(): Layout {
    return computeLayout(
      this.scale.width,
      this.scale.height,
      this.room.width,
      this.room.height,
      DPR,
    );
  }

  private showResult(): void {
    this.result?.destroy();
    this.result = new ResultPanel(
      this,
      {
        loops: loopsUsed(this.session.state),
        par: this.room.par,
        hasNext: this.index < CAMPAIGN.length - 1,
      },
      (a: ResultAction) => {
        if (a === 'next') this.scene.restart({ index: this.index + 1 });
        else if (a === 'video') this.openReplay();
        else this.command(a);
      },
    );
  }

  private replay: ReplayOverlay | undefined;

  /** Open the replay exporter for the solved room. Game input pauses while it is open. */
  private openReplay(): void {
    const st = this.session.state;
    if (!st.solved || this.replay) return;
    this.input.enabled = false;
    if (this.input.keyboard) this.input.keyboard.enabled = false;
    this.replay = new ReplayOverlay(this.room, st.ghosts, st.current, () => {
      this.replay = undefined;
      this.input.enabled = true;
      if (this.input.keyboard) this.input.keyboard.enabled = true;
    });
  }

  /** The open replay overlay, for browser tests. */
  get replayOverlay(): ReplayOverlay | undefined {
    return this.replay;
  }

  private refreshControls(): void {
    const solved = this.session.state.solved;
    this.controls?.setEnabled('undo', canUndo(this.session));
    this.controls?.setEnabled('wait', !solved);
  }
}
