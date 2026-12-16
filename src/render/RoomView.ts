import Phaser from 'phaser';
import {
  activePlates,
  litTiles,
  samePos,
  type Direction,
  type GameState,
  type Pos,
  type Room,
} from '../core';
import { shareOffsets, tileCenter, type Layout } from './layout';
import { sfx } from './sfx';
import { hash2 } from './sprites/art';
import { FONT, THEME, TIMING, ghostColor } from './theme';

interface Actor {
  readonly container: Phaser.GameObjects.Container;
  readonly sprite: Phaser.GameObjects.Image;
  readonly ghost: boolean;
  /** Last drawn tile, to tell which way it walked. */
  at: Pos;
}

/** Resolve when a tween finishes. */
function tween(
  scene: Phaser.Scene,
  config: Phaser.Types.Tweens.TweenBuilderConfig,
  duration: number,
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.add({ ...config, duration: Math.max(1, duration), onComplete: () => resolve() });
  });
}

const wait = (scene: Phaser.Scene, ms: number) =>
  new Promise<void>((r) => scene.time.delayedCall(ms, r));

/**
 * Draws a room with pixel-art sprites, plus the HUD (room title, rewind clock, Dave count).
 * Read-only view of core state: it never changes rules. Call sync() after every state change.
 */
export class RoomView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly things: Phaser.GameObjects.Container;
  private readonly fx: Phaser.GameObjects.Container;
  private readonly plates: Phaser.GameObjects.Image[] = [];
  private readonly doors: Phaser.GameObjects.Image[] = [];
  private readonly boxes: Phaser.GameObjects.Image[] = [];
  private readonly laserGfx: Phaser.GameObjects.Graphics;
  private readonly hudGfx: Phaser.GameObjects.Graphics;
  private readonly hudText: Phaser.GameObjects.Text;
  private readonly hudTitle: Phaser.GameObjects.Text;
  private readonly hudHeads: Phaser.GameObjects.Container;
  private readonly exit: Phaser.GameObjects.Image;
  private readonly ghosts: Actor[] = [];
  private readonly player: Actor;
  private hintGhost: Phaser.GameObjects.Image | undefined;
  private hintTrack: readonly Pos[] | undefined;
  private lastPlates: boolean[] = [];
  private lastDoors: boolean[] = [];
  private lit = false;
  private readonly timers: Phaser.Time.TimerEvent[] = [];
  /** Cosmetic: fading footprints behind ghosts as they move. */
  trail = false;
  /** A friend's loop count, drawn as outlined heads after yours ("Beat my loops"). */
  target: number | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly room: Room,
    private readonly layout: Layout,
    private readonly title = '',
  ) {
    this.root = scene.add.container(0, 0);
    this.drawStatic();
    const { tile } = layout;
    for (const p of room.plates) {
      const c = tileCenter(layout, p.pos);
      const img = scene.add.image(c.x, c.y, `plate_up_${p.link}`).setDisplaySize(tile, tile);
      this.plates.push(img);
      this.root.add(img);
    }
    for (const d of room.doors) {
      const c = tileCenter(layout, d.pos);
      const img = scene.add.image(c.x, c.y, `door_${d.link}`).setDisplaySize(tile, tile);
      this.doors.push(img);
      this.root.add(img);
    }
    const e = tileCenter(layout, room.exit);
    this.exit = scene.add.image(e.x, e.y, 'elevator').setDisplaySize(tile, tile);
    this.root.add(this.exit);
    this.laserGfx = scene.add.graphics();
    this.things = scene.add.container(0, 0);
    for (const b of room.boxes) {
      const c = tileCenter(layout, b);
      const img = scene.add.image(c.x, c.y, 'box').setDisplaySize(tile, tile);
      this.boxes.push(img);
      this.things.add(img);
    }
    this.player = this.makeActor(-1);
    this.fx = scene.add.container(0, 0);
    this.hudGfx = scene.add.graphics();
    const fs = Math.round(Math.max(14, layout.hud.h * 0.26));
    this.hudTitle = scene.add
      .text(layout.hud.x, layout.hud.y + layout.hud.h * 0.02, title, {
        fontFamily: FONT,
        fontSize: `${fs}px`,
        color: '#ffd54f',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0);
    // Shrink long titles to fit the HUD width.
    while (this.hudTitle.width > layout.hud.w && this.hudTitle.style.fontSize !== '10px') {
      const size = parseInt(String(this.hudTitle.style.fontSize), 10);
      this.hudTitle.setFontSize(Math.max(10, size - 1));
    }
    this.hudText = scene.add
      .text(layout.hud.x + layout.hud.w, layout.hud.y + layout.hud.h * 0.66, '', {
        fontFamily: FONT,
        fontSize: `${Math.round(fs * 0.85)}px`,
        color: '#a9b0c0',
      })
      .setOrigin(1, 0);
    this.hudHeads = scene.add.container(0, 0);
    this.root.add([
      this.laserGfx,
      this.things,
      this.fx,
      this.hudGfx,
      this.hudTitle,
      this.hudText,
      this.hudHeads,
    ]);
    // Lasers flicker a little; the player blinks now and then.
    this.timers.push(
      scene.time.addEvent({
        delay: 70,
        loop: true,
        callback: () => this.laserGfx.setAlpha(0.82 + Math.random() * 0.18),
      }),
      scene.time.addEvent({ delay: 2600, loop: true, callback: () => this.blink() }),
    );
  }

  destroy(): void {
    for (const t of this.timers) t.remove();
    this.scene.tweens.killTweensOf(this.root.list);
    this.root.destroy(true);
  }

  /** Bring the view in line with `state`, animating moves over `duration` ms. */
  async sync(state: GameState, duration: number = TIMING.step): Promise<void> {
    while (this.ghosts.length < state.ghosts.length)
      this.ghosts.push(this.makeActor(this.ghosts.length));
    while (this.ghosts.length > state.ghosts.length) this.ghosts.pop()?.container.destroy();

    this.drawPlatesAndDoors(state, duration > 0);
    this.drawHud(state);

    const targets = this.actorTargets(state);
    const boxTargets = state.boxes.map((p, i) => ({
      box: this.boxes[i],
      ...tileCenter(this.layout, p),
    }));
    void this.placeHint(state, duration);
    if (duration <= 0) {
      for (const { actor, x, y, pos } of targets) {
        actor.container.setPosition(x, y);
        actor.at = pos;
      }
      for (const { box, x, y } of boxTargets) box?.setPosition(x, y);
      this.drawLasers(state);
      this.sortDepth();
      return;
    }
    if (this.trail) this.dropTrail();
    const pushed = boxTargets.some(({ box, x, y }) => box && (box.x !== x || box.y !== y));
    if (pushed) sfx.push();
    const hops: Promise<void>[] = [];
    const moves = targets.map(({ actor, x, y, pos }) => {
      const moved = !samePos(actor.at, pos);
      if (moved) {
        // A small hop while walking.
        hops.push(
          tween(
            this.scene,
            { targets: actor.sprite, y: actor.sprite.y - this.layout.tile * 0.06, yoyo: true },
            duration / 2,
          ),
        );
        if (pos.x !== actor.at.x) actor.sprite.setFlipX(pos.x < actor.at.x);
        actor.sprite.setTexture(actor.ghost ? 'ghost_step' : 'dave_step');
      }
      actor.at = pos;
      return tween(this.scene, { targets: actor.container, x, y, ease: 'Quad.Out' }, duration).then(
        () => {
          if (moved) actor.sprite.setTexture(actor.ghost ? 'ghost' : 'dave');
        },
      );
    });
    await Promise.all([
      ...boxTargets.map(({ box, x, y }) =>
        box
          ? tween(this.scene, { targets: box, x, y, ease: 'Quad.Out' }, duration)
          : Promise.resolve(),
      ),
      ...moves,
      ...hops,
    ]);
    this.drawLasers(state);
    this.sortDepth();
  }

  /** Show (or hide with undefined) a faint hint Dave following `track` step by step. */
  setHint(track: readonly Pos[] | undefined, state: GameState): void {
    this.hintTrack = track;
    if (!track) {
      this.hintGhost?.destroy();
      this.hintGhost = undefined;
      return;
    }
    if (!this.hintGhost) {
      const p = tileCenter(this.layout, track[0] ?? this.room.start);
      this.hintGhost = this.scene.add
        .image(p.x, p.y - this.layout.tile * 0.12, 'ghost')
        .setDisplaySize(this.layout.tile * 0.9, this.layout.tile * 0.9)
        .setTint(THEME.exit)
        .setAlpha(0.45);
      this.things.addAt(this.hintGhost, 0);
      this.scene.tweens.add({
        targets: this.hintGhost,
        alpha: 0.2,
        duration: 600,
        yoyo: true,
        repeat: -1,
      });
    }
    void this.placeHint(state, 0);
  }

  private placeHint(state: GameState, duration: number): Promise<void> {
    const ghost = this.hintGhost;
    const pos = this.hintTrack?.[Math.min(state.step, (this.hintTrack?.length ?? 1) - 1)];
    if (!ghost || !pos) return Promise.resolve();
    const c = tileCenter(this.layout, pos);
    const y = c.y - this.layout.tile * 0.12;
    if (duration <= 0) {
      ghost.setPosition(c.x, y);
      return Promise.resolve();
    }
    return tween(this.scene, { targets: ghost, x: c.x, y, ease: 'Quad.Out' }, duration);
  }

  /** Nudge the player toward a blocked direction, with a thud. */
  async bump(dir: Pos, line?: string): Promise<void> {
    sfx.bump();
    const c = this.player.container;
    const d = this.layout.tile * 0.14;
    const x0 = c.x;
    const y0 = c.y;
    if (line) this.say(this.player, line, 900);
    await tween(this.scene, { targets: c, x: x0 + dir.x * d, y: y0 + dir.y * d }, TIMING.bump / 2);
    await tween(this.scene, { targets: c, x: x0, y: y0 }, TIMING.bump / 2);
  }

  /**
   * Loop end: a VHS-style REWIND, everyone snaps back to the start, the newest Past Dave joins
   * and says something it is sure about.
   */
  async loopReset(
    state: GameState,
    quip?: string,
    duration: number = TIMING.loopReset,
  ): Promise<void> {
    sfx.rewind();
    const { width: vw, height: vh } = this.scene.scale;
    const flash = this.scene.add.rectangle(vw / 2, vh / 2, vw, vh, 0x8fd0ff, 0.0).setDepth(20);
    const lines = this.scene.add.graphics().setDepth(20);
    for (let y = 0; y < vh; y += 6) lines.fillStyle(0x000000, 0.18).fillRect(0, y, vw, 2);
    const g = this.layout;
    const label = this.scene.add
      .text(g.gridX + g.tile * 0.3, g.gridY + g.tile * 0.2, '◀◀ REWIND', {
        fontFamily: FONT,
        fontSize: `${Math.round(Math.max(22, g.tile * 0.55))}px`,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#1c1a26',
        strokeThickness: 6,
      })
      .setDepth(21);
    this.scene.cameras.main.shake(duration * 0.5, 0.004);
    const all = () => [...this.ghosts, this.player].map((a) => a.container);
    await Promise.all([
      tween(this.scene, { targets: flash, fillAlpha: 0.22, yoyo: true }, duration * 0.3),
      tween(this.scene, { targets: all(), alpha: 0, scaleX: 0.2, scaleY: 1.4 }, duration * 0.45),
    ]);
    await this.sync(state, 0);
    for (const c of all()) c.setScale(0.2, 1.4);
    await tween(
      this.scene,
      { targets: all(), alpha: 1, scaleX: 1, scaleY: 1, ease: 'Back.Out' },
      duration * 0.45,
    );
    flash.destroy();
    lines.destroy();
    this.scene.tweens.add({
      targets: label,
      alpha: 0,
      duration: 300,
      onComplete: () => label.destroy(),
    });
    const newest = this.ghosts[this.ghosts.length - 1];
    if (newest && quip) this.say(newest, quip, 2200);
  }

  /** Solved: the elevator opens, Dave walks in, DING, confetti sized by the result. */
  async celebrate(loops: number, par: number | undefined): Promise<void> {
    const big = par === undefined || loops <= par;
    const { tile } = this.layout;
    this.exit.setTexture('elevator_open');
    sfx.ding();
    const e = tileCenter(this.layout, this.room.exit);
    const ding = this.scene.add
      .text(e.x, e.y - tile * 0.8, 'DING!', {
        fontFamily: FONT,
        fontSize: `${Math.round(tile * 0.5)}px`,
        color: '#ffd54f',
        fontStyle: 'bold',
        stroke: '#1c1a26',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setScale(0.2);
    this.fx.add(ding);
    void tween(
      this.scene,
      { targets: ding, scale: 1, y: ding.y - tile * 0.3, ease: 'Back.Out' },
      380,
    );
    const confetti = big ? 40 : 14;
    const colors = [0xffd54f, 0x7cffb2, 0xff8a65, 0x6ec6ff, 0xf06292];
    for (let i = 0; i < confetti; i++) {
      const s = Math.max(3, Math.round(tile * 0.09));
      const r = this.scene.add.rectangle(e.x, e.y, s, s, colors[i % colors.length]);
      this.fx.add(r);
      const a = (i / confetti) * Math.PI * 2;
      const dist = tile * (big ? 2.5 : 1.4) * (0.6 + hash2(i, loops) * 0.6);
      this.scene.tweens.add({
        targets: r,
        x: e.x + Math.cos(a) * dist,
        y: e.y + Math.sin(a) * dist + tile * 0.5,
        angle: 360,
        alpha: 0,
        duration: 900 + hash2(i, 3) * 400,
        ease: 'Cubic.Out',
        onComplete: () => r.destroy(),
      });
    }
    await tween(
      this.scene,
      { targets: this.player.container, scale: 0.6, alpha: 0.2, y: e.y - tile * 0.1 },
      500,
    );
    await wait(this.scene, 450);
  }

  /** A speech bubble above an actor. */
  private say(actor: Actor, text: string, ms: number): void {
    const { tile } = this.layout;
    const fs = Math.round(Math.max(13, tile * 0.24));
    const t = this.scene.add
      .text(0, 0, text, {
        fontFamily: FONT,
        fontSize: `${fs}px`,
        color: '#2a2238',
        wordWrap: { width: Math.max(160, tile * 3.2) },
        align: 'center',
      })
      .setOrigin(0.5, 1);
    const pad = fs * 0.45;
    const bg = this.scene.add.graphics();
    const w = t.width + pad * 2;
    const h = t.height + pad * 1.4;
    bg.fillStyle(0x1c1a26, 1).fillRoundedRect(-w / 2 - 2, -h - 2, w + 4, h + 4, 7);
    bg.fillStyle(0xfff8dc, 1).fillRoundedRect(-w / 2, -h, w, h, 6);
    bg.fillStyle(0xfff8dc, 1).fillTriangle(-6, -1, 6, -1, 0, 8);
    t.setPosition(0, -pad * 0.7);
    const bubble = this.scene.add.container(actor.container.x, actor.container.y - tile * 0.75, [
      bg,
      t,
    ]);
    bubble.setDepth(15);
    // Keep the bubble on screen.
    const half = w / 2 + 6;
    bubble.x = Phaser.Math.Clamp(bubble.x, half, this.scene.scale.width - half);
    this.fx.add(bubble);
    bubble.setScale(0.3);
    this.scene.tweens.add({ targets: bubble, scale: 1, duration: 180, ease: 'Back.Out' });
    this.scene.tweens.add({
      targets: bubble,
      alpha: 0,
      delay: ms,
      duration: 250,
      onComplete: () => bubble.destroy(),
    });
  }

  /** Dave says something (tutorial reactions, bumps). */
  playerSays(text: string, ms = 1400): void {
    this.say(this.player, text, ms);
  }

  // ---- drawing -----------------------------------------------------------------------------

  private isWall(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.room.width || y >= this.room.height) return true;
    return this.room.walls.some((w) => w.x === x && w.y === y);
  }

  /** A wall with no floor among its 8 neighbours. */
  private isDeep(x: number, y: number): boolean {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= this.room.width || ny >= this.room.height) continue;
        if (!this.isWall(nx, ny)) return false;
      }
    return true;
  }

  private drawStatic(): void {
    const { tile, gridX, gridY } = this.layout;
    const s = this.scene;
    // Soft drop shadow under the whole room.
    const shadow = s.add.graphics();
    shadow
      .fillStyle(0x000000, 0.35)
      .fillRoundedRect(
        gridX - 6,
        gridY + 8,
        tile * this.room.width + 12,
        tile * this.room.height + 6,
        10,
      );
    this.root.add(shadow);
    const shades = s.add.graphics();
    const decor = ['plant', 'poster', 'clock', 'window', 'cooler'];
    for (let y = 0; y < this.room.height; y++) {
      for (let x = 0; x < this.room.width; x++) {
        const cx = gridX + (x + 0.5) * tile;
        const cy = gridY + (y + 0.5) * tile;
        if (this.isWall(x, y)) {
          const front = !this.isWall(x, y + 1);
          if (!front && this.isDeep(x, y)) {
            this.root.add(s.add.image(cx, cy, 'wall_deep').setDisplaySize(tile, tile));
            continue;
          }
          this.root.add(
            s.add.image(cx, cy, front ? 'wall_front' : 'wall').setDisplaySize(tile, tile),
          );
          const laserHere = this.room.lasers.some((l) => l.pos.x === x && l.pos.y === y);
          const roll = hash2(x, y, this.room.width * 31 + this.room.height);
          if (front && !laserHere && roll < 0.33) {
            const key = decor[Math.floor(hash2(y, x, 5) * decor.length)] ?? 'plant';
            this.root.add(s.add.image(cx, cy, `decor_${key}`).setDisplaySize(tile, tile));
          }
        } else {
          this.root.add(
            s.add
              .image(cx, cy, (x + y) % 2 === 0 ? 'carpet0' : 'carpet1')
              .setDisplaySize(tile, tile),
          );
          // Walls cast a short shadow onto the floor below and to the right.
          if (this.isWall(x, y - 1))
            shades
              .fillStyle(0x000000, 0.28)
              .fillRect(cx - tile / 2, cy - tile / 2, tile, tile * 0.18);
          if (this.isWall(x - 1, y))
            shades
              .fillStyle(0x000000, 0.16)
              .fillRect(cx - tile / 2, cy - tile / 2, tile * 0.1, tile);
        }
      }
    }
    this.root.add(shades);
    const st = tileCenter(this.layout, this.room.start);
    this.root.add(s.add.image(st.x, st.y, 'start').setDisplaySize(tile, tile));
    for (const o of this.room.oneWays) {
      const c = tileCenter(this.layout, o.pos);
      this.root.add(
        s.add.image(c.x, c.y, 'oneway').setDisplaySize(tile, tile).setAngle(dirAngle(o.dir)),
      );
    }
    for (const l of this.room.lasers) {
      const c = tileCenter(this.layout, l.pos);
      this.root.add(
        s.add.image(c.x, c.y, 'emitter').setDisplaySize(tile, tile).setAngle(dirAngle(l.dir)),
      );
    }
  }

  private drawPlatesAndDoors(state: GameState, animate: boolean): void {
    const plates = activePlates(state);
    this.room.plates.forEach((p, i) => {
      const on = plates[i] === true;
      this.plates[i]?.setTexture(on ? `plate_down_${p.link}` : `plate_up_${p.link}`);
    });
    this.room.doors.forEach((d, i) => {
      const open = state.openDoors[i] === true;
      this.doors[i]?.setTexture(open ? `door_open_${d.link}` : `door_${d.link}`);
    });
    if (animate) {
      if (plates.some((on, i) => on && !this.lastPlates[i])) sfx.plate();
      const opened = state.openDoors.some((o, i) => o && !this.lastDoors[i]);
      const closed = state.openDoors.some((o, i) => !o && this.lastDoors[i]);
      if (opened) sfx.door(true);
      else if (closed) sfx.door(false);
    }
    this.lastPlates = plates;
    this.lastDoors = [...state.openDoors];
  }

  /**
   * HUD: room title (left), "rewind in N" (right), the clock bar of steps left, and one head per
   * Dave in this room (Past Daves in their colours, then you).
   */
  private drawHud(state: GameState): void {
    const { hud, tile } = this.layout;
    const g = this.hudGfx.clear();
    const L = state.room.loopLength;
    const left = L - state.step;
    this.hudText.setText(left > 0 ? `rewind in ${left}` : 'rewinding...');
    this.hudText.setColor(left <= 3 ? '#ff8a8a' : '#a9b0c0');
    const barY = hud.y + hud.h * 0.4;
    const barH = Math.max(10, Math.round(hud.h * 0.2));
    const gap = Math.max(2, Math.round(hud.w / L / 8));
    const segW = (hud.w - gap * (L - 1)) / L;
    g.fillStyle(0x0e0f18, 1).fillRoundedRect(hud.x - 4, barY - 4, hud.w + 8, barH + 8, 6);
    for (let i = 0; i < L; i++) {
      const on = i < left;
      const warn = left <= 3;
      g.fillStyle(on ? (warn ? 0xff6b6b : 0x7cffb2) : 0x2d3350, 1);
      g.fillRect(hud.x + i * (segW + gap), barY, segW, barH);
      if (on)
        g.fillStyle(0xffffff, 0.25).fillRect(hud.x + i * (segW + gap), barY, segW, barH * 0.3);
    }
    // Heads: one per Dave.
    this.hudHeads.removeAll(true);
    const size = Math.max(18, Math.min(hud.h * 0.36, tile * 0.6));
    const y = barY + barH + 4 + size / 2;
    const loops = state.ghosts.length + 1;
    for (let i = 0; i < loops; i++) {
      const live = i === loops - 1;
      const img = this.scene.add
        .image(hud.x + size / 2 + i * size * 0.9, y, live ? 'dave' : 'ghost')
        .setDisplaySize(size, size);
      if (!live) img.setTint(ghostColor(i));
      this.hudHeads.add(img);
    }
    if (this.target !== undefined) {
      for (let i = 0; i < this.target; i++) {
        const img = this.scene.add
          .image(hud.x + hud.w - size / 2 - i * size * 0.9, y, 'ghost')
          .setDisplaySize(size, size)
          .setTint(0xffd54f)
          .setAlpha(0.6);
        this.hudHeads.add(img);
      }
    }
  }

  /** Beams: from each emitter through every lit tile in its direction. */
  private drawLasers(state: GameState): void {
    const g = this.laserGfx.clear();
    if (this.room.lasers.length === 0) return;
    const lit = litTiles(state);
    const { tile } = this.layout;
    let any = false;
    for (const l of this.room.lasers) {
      const [dx, dy] = dirVec(l.dir);
      let p = { x: l.pos.x + dx, y: l.pos.y + dy };
      let last: Pos | undefined;
      while (lit.has(p.y * this.room.width + p.x)) {
        last = p;
        p = { x: p.x + dx, y: p.y + dy };
      }
      const a = tileCenter(this.layout, l.pos);
      const start = { x: a.x + dx * tile * 0.45, y: a.y + dy * tile * 0.45 };
      if (!last) continue;
      any = true;
      const endTile = tileCenter(this.layout, last);
      const end = { x: endTile.x + dx * tile * 0.5, y: endTile.y + dy * tile * 0.5 };
      g.lineStyle(tile * 0.34, 0xff2d55, 0.12).lineBetween(start.x, start.y, end.x, end.y);
      g.lineStyle(tile * 0.18, 0xff2d55, 0.3).lineBetween(start.x, start.y, end.x, end.y);
      g.lineStyle(tile * 0.07, 0xff6680, 1).lineBetween(start.x, start.y, end.x, end.y);
      g.lineStyle(tile * 0.025, 0xffe0e6, 1).lineBetween(start.x, start.y, end.x, end.y);
      // Sparks where the beam stops.
      g.fillStyle(0xffe0e6, 0.9).fillCircle(end.x, end.y, tile * 0.06);
    }
    if (any && !this.lit) sfx.laser();
    this.lit = any;
  }

  /** Faint footprints where each ghost stands now. */
  private dropTrail(): void {
    this.ghosts.forEach((g, i) => {
      const dot = this.scene.add.rectangle(
        g.container.x,
        g.container.y + this.layout.tile * 0.3,
        this.layout.tile * 0.16,
        this.layout.tile * 0.08,
        ghostColor(i),
        0.6,
      );
      this.things.addAt(dot, 0);
      this.scene.tweens.add({
        targets: dot,
        alpha: 0,
        duration: 900,
        onComplete: () => dot.destroy(),
      });
    });
  }

  private blink(): void {
    const s = this.player.sprite;
    if (s.texture.key !== 'dave') return;
    s.setTexture('dave_blink');
    this.scene.time.delayedCall(140, () => {
      if (s.active && s.texture.key === 'dave_blink') s.setTexture('dave');
    });
  }

  private makeActor(ghostIndex: number): Actor {
    const { tile } = this.layout;
    const start = tileCenter(this.layout, this.room.start);
    const container = this.scene.add.container(start.x, start.y);
    const ghost = ghostIndex >= 0;
    const shadow = this.scene.add.ellipse(0, tile * 0.36, tile * 0.6, tile * 0.18, 0x000000, 0.35);
    const sprite = this.scene.add
      .image(0, -tile * 0.08, ghost ? 'ghost' : 'dave')
      .setDisplaySize(tile * 0.92, tile * 0.92);
    container.add([shadow, sprite]);
    if (ghost) {
      sprite.setTint(ghostColor(ghostIndex)).setAlpha(0.85);
      const r = Math.max(7, tile * 0.15);
      const badge = this.scene.add.circle(tile * 0.3, -tile * 0.42, r, ghostColor(ghostIndex));
      badge.setStrokeStyle(2, 0x1c1a26);
      const n = this.scene.add
        .text(tile * 0.3, -tile * 0.42, String(ghostIndex + 1), {
          fontFamily: FONT,
          fontSize: `${Math.round(r * 1.4)}px`,
          color: '#1c1a26',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0.55);
      container.add([badge, n]);
    } else {
      // Idle bob so Dave looks alive.
      this.scene.tweens.add({
        targets: sprite,
        scaleY: sprite.scaleY * 1.04,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
    this.things.add(container);
    return { container, sprite, ghost, at: this.room.start };
  }

  /** Draw lower things in front of higher ones; the live player wins ties. */
  private sortDepth(): void {
    const list = this.things.list as (Phaser.GameObjects.Components.Transform &
      Phaser.GameObjects.GameObject)[];
    list.sort((a, b) => {
      const d = a.y - b.y;
      if (Math.abs(d) > 1) return d;
      if (a === this.player.container) return 1;
      if (b === this.player.container) return -1;
      return 0;
    });
  }

  /** Where each actor should be drawn, spreading actors that share a tile. */
  private actorTargets(state: GameState): { actor: Actor; x: number; y: number; pos: Pos }[] {
    const entries: { actor: Actor; pos: Pos }[] = [
      ...this.ghosts.map((actor, i) => ({ actor, pos: state.ghostPos[i] ?? state.room.start })),
      { actor: this.player, pos: state.playerPos },
    ];
    return entries.map(({ actor, pos }) => {
      const sharing = entries.filter((e) => samePos(e.pos, pos));
      const offset = shareOffsets(sharing.length)[sharing.findIndex((e) => e.actor === actor)] ?? {
        x: 0,
        y: 0,
      };
      const c = tileCenter(this.layout, pos);
      return {
        actor,
        pos,
        x: c.x + offset.x * this.layout.tile,
        y: c.y + offset.y * this.layout.tile,
      };
    });
  }
}

function dirVec(d: Direction): [number, number] {
  return d === 'up' ? [0, -1] : d === 'down' ? [0, 1] : d === 'left' ? [-1, 0] : [1, 0];
}

function dirAngle(d: Direction): number {
  return d === 'right' ? 0 : d === 'down' ? 90 : d === 'left' ? 180 : 270;
}
