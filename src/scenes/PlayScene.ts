import Phaser from 'phaser';
import {
  act,
  canUndo,
  isLoopOver,
  loopsUsed,
  newSession,
  nextLoop,
  parseRoom,
  restart,
  undo,
  type Action,
  type Room,
  type RoomJson,
  type Session,
} from '../core';
import { Controls, type ControlId } from '../render/Controls';
import { computeLayout, tileAt, type Layout } from '../render/layout';
import { RoomView } from '../render/RoomView';
import { TIMING } from '../render/theme';
import { keyCommand, swipeDirection, tapAction } from './input';
import room001 from '../levels/room-001.json';

type Command = Action | 'undo' | 'restart';

const DIRS: Record<Action, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  wait: { x: 0, y: 0 },
};

export interface PlaySceneData {
  room?: RoomJson;
}

/**
 * Plays one room. Turns input into core actions and animates the result; all rules live in
 * src/core. Commands that arrive mid-animation are queued (latest one wins).
 */
export class PlayScene extends Phaser.Scene {
  private room!: Room;
  private session!: Session;
  private layout!: Layout;
  private view?: RoomView;
  private controls?: Controls;
  private busy = false;
  private queued: Command | undefined;
  private downAt: { x: number; y: number; inControls: boolean } | undefined;

  constructor() {
    super('play');
  }

  init(data: PlaySceneData): void {
    this.room = parseRoom(data.room ?? room001);
    this.session = newSession(this.room);
    this.busy = false;
    this.queued = undefined;
  }

  create(): void {
    this.build();
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));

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
      const swipe = swipeDirection(p.x - down.x, p.y - down.y);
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
    this.layout = computeLayout(
      this.scale.width,
      this.scale.height,
      this.room.width,
      this.room.height,
    );
    this.view = new RoomView(this, this.room, this.layout);
    this.controls = new Controls(this, this.layout, (id: ControlId) => this.command(id));
    void this.view.sync(this.session.state, 0);
    this.refreshControls();
  }

  private onResize(): void {
    this.tweens.killAll();
    this.build();
    this.busy = false;
  }

  private command(cmd: Command): void {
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
    if (cmd === 'restart') {
      this.session = restart(this.session);
      await view.loopReset(this.session.state);
      return;
    }
    if (cmd === 'undo') {
      const prev = this.session;
      this.session = undo(this.session);
      if (this.session !== prev) await view.sync(this.session.state, TIMING.undo);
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
    if (s.solved) {
      this.refreshControls();
      await view.celebrate(loopsUsed(s), this.room.par);
      this.events.emit('solved', { room: this.room, loops: loopsUsed(s) });
      return;
    }
    if (isLoopOver(s)) {
      await new Promise((r) => this.time.delayedCall(120, r));
      this.session = nextLoop(this.session);
      await view.loopReset(this.session.state);
    }
  }

  private refreshControls(): void {
    const solved = this.session.state.solved;
    this.controls?.setEnabled('undo', canUndo(this.session));
    this.controls?.setEnabled('wait', !solved);
  }
}
