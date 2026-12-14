import Phaser from 'phaser';
import { activePlates, samePos, type GameState, type Pos, type Room } from '../core';
import { shareOffsets, tileCenter, type Layout } from './layout';
import { THEME, TIMING, ghostColor, linkColor } from './theme';

type Actor = { container: Phaser.GameObjects.Container; ring?: Phaser.GameObjects.Arc };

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

/**
 * Draws a room and its actors. Read-only view of core state: it never changes rules.
 * Call sync() after every state change.
 */
export class RoomView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly plateGfx: Phaser.GameObjects.Graphics;
  private readonly doorGfx: Phaser.GameObjects.Graphics;
  private readonly hudGfx: Phaser.GameObjects.Graphics;
  private readonly actorLayer: Phaser.GameObjects.Container;
  private readonly ghosts: Actor[] = [];
  private readonly player: Actor;
  private readonly exitGlow: Phaser.GameObjects.Arc;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly room: Room,
    private readonly layout: Layout,
  ) {
    this.root = scene.add.container(0, 0);
    this.drawStatic();
    this.plateGfx = scene.add.graphics();
    this.doorGfx = scene.add.graphics();
    this.hudGfx = scene.add.graphics();
    const exit = tileCenter(layout, room.exit);
    this.exitGlow = scene.add.circle(exit.x, exit.y, layout.tile * 0.3, THEME.exit, 0.25);
    this.actorLayer = scene.add.container(0, 0);
    this.player = this.makeActor(-1);
    this.root.add([this.plateGfx, this.doorGfx, this.exitGlow, this.actorLayer, this.hudGfx]);
    scene.tweens.add({
      targets: this.exitGlow,
      scale: 1.35,
      alpha: 0.1,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.exitGlow);
    this.root.destroy(true);
  }

  /** Bring the view in line with `state`, animating actor moves over `duration` ms. */
  async sync(state: GameState, duration: number = TIMING.step): Promise<void> {
    while (this.ghosts.length < state.ghosts.length) {
      const g = this.makeActor(this.ghosts.length);
      this.ghosts.push(g);
    }
    while (this.ghosts.length > state.ghosts.length) this.ghosts.pop()?.container.destroy();
    this.actorLayer.bringToTop(this.player.container);

    this.drawPlatesAndDoors(state);
    this.drawHud(state);

    const targets = this.actorTargets(state);
    if (duration <= 0) {
      for (const { actor, x, y } of targets) actor.container.setPosition(x, y);
      return;
    }
    await Promise.all(
      targets.map(({ actor, x, y }) =>
        tween(this.scene, { targets: actor.container, x, y, ease: 'Quad.Out' }, duration),
      ),
    );
  }

  /** Nudge the player toward a blocked direction: feedback that the move did nothing. */
  async bump(dir: Pos): Promise<void> {
    const c = this.player.container;
    const d = this.layout.tile * 0.12;
    const x0 = c.x;
    const y0 = c.y;
    await tween(this.scene, { targets: c, x: x0 + dir.x * d, y: y0 + dir.y * d }, TIMING.bump / 2);
    await tween(this.scene, { targets: c, x: x0, y: y0 }, TIMING.bump / 2);
  }

  /** Loop end: actors fade out, jump to the start, the newest ghost joins, all fade in. */
  async loopReset(state: GameState, duration: number = TIMING.loopReset): Promise<void> {
    const all = () => [...this.ghosts, this.player].map((a) => a.container);
    await tween(this.scene, { targets: all(), alpha: 0, scale: 0.6 }, duration / 2);
    await this.sync(state, 0);
    for (const c of all()) {
      c.setScale(0.6);
    }
    await tween(this.scene, { targets: all(), alpha: 1, scale: 1, ease: 'Back.Out' }, duration / 2);
  }

  /** Solved: pulse the exit and a ring burst sized by how close to par the result is. */
  async celebrate(loops: number, par: number | undefined): Promise<void> {
    const big = par === undefined || loops <= par;
    const exit = tileCenter(this.layout, this.room.exit);
    const rings = big ? 3 : 1;
    const waits: Promise<void>[] = [];
    for (let i = 0; i < rings; i++) {
      const ring = this.scene.add.circle(exit.x, exit.y, this.layout.tile * 0.4);
      ring.setStrokeStyle(Math.max(2, this.layout.tile * 0.06), THEME.exit, 1);
      this.root.add(ring);
      waits.push(
        new Promise((resolve) =>
          this.scene.time.delayedCall(i * 160, () => {
            void tween(
              this.scene,
              { targets: ring, scale: big ? 6 : 3, alpha: 0, ease: 'Cubic.Out' },
              700,
            ).then(() => {
              ring.destroy();
              resolve();
            });
          }),
        ),
      );
    }
    await Promise.all(waits);
  }

  // ---- drawing -----------------------------------------------------------------------------

  private drawStatic(): void {
    const { tile, gridX, gridY } = this.layout;
    const g = this.scene.add.graphics();
    this.root.add(g);
    const inset = Math.max(1, Math.round(tile * 0.04));
    for (let y = 0; y < this.room.height; y++) {
      for (let x = 0; x < this.room.width; x++) {
        const px = gridX + x * tile;
        const py = gridY + y * tile;
        if (this.room.walls.some((w) => w.x === x && w.y === y)) {
          g.fillStyle(THEME.wall).fillRect(px, py, tile, tile);
          g.fillStyle(THEME.wallTop).fillRect(
            px + inset,
            py + inset,
            tile - inset * 2,
            tile * 0.55,
          );
        } else {
          g.fillStyle(THEME.floor).fillRect(px, py, tile, tile);
          g.lineStyle(1, THEME.floorLine, 1).strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
        }
      }
    }
    // Exit: concentric square.
    const e = tileCenter(this.layout, this.room.exit);
    g.lineStyle(Math.max(2, tile * 0.07), THEME.exit, 1);
    g.strokeRect(e.x - tile * 0.32, e.y - tile * 0.32, tile * 0.64, tile * 0.64);
    g.fillStyle(THEME.exit, 0.35).fillRect(
      e.x - tile * 0.16,
      e.y - tile * 0.16,
      tile * 0.32,
      tile * 0.32,
    );
    // Start: faint dot.
    const s = tileCenter(this.layout, this.room.start);
    g.fillStyle(THEME.player, 0.12).fillCircle(s.x, s.y, tile * 0.38);
  }

  private drawPlatesAndDoors(state: GameState): void {
    const { tile } = this.layout;
    const plates = activePlates(state);
    const pg = this.plateGfx.clear();
    this.room.plates.forEach((p, i) => {
      const c = tileCenter(this.layout, p.pos);
      const color = linkColor(p.link);
      const on = plates[i] === true;
      const r = tile * 0.36;
      pg.fillStyle(color, on ? 0.9 : 0.25).fillRoundedRect(
        c.x - r,
        c.y - r,
        r * 2,
        r * 2,
        tile * 0.08,
      );
      pg.lineStyle(Math.max(2, tile * 0.05), color, 1).strokeRoundedRect(
        c.x - r,
        c.y - r,
        r * 2,
        r * 2,
        tile * 0.08,
      );
    });
    const dg = this.doorGfx.clear();
    this.room.doors.forEach((d, i) => {
      const color = linkColor(d.link);
      const px = this.layout.gridX + d.pos.x * tile;
      const py = this.layout.gridY + d.pos.y * tile;
      const open = state.openDoors[i] === true;
      if (open) {
        dg.lineStyle(Math.max(2, tile * 0.05), color, 0.6);
        dg.strokeRect(px + tile * 0.08, py + tile * 0.08, tile * 0.84, tile * 0.84);
      } else {
        dg.fillStyle(color, 0.85).fillRect(
          px + tile * 0.04,
          py + tile * 0.04,
          tile * 0.92,
          tile * 0.92,
        );
        dg.fillStyle(THEME.bg, 0.35);
        for (let k = 1; k <= 3; k++)
          dg.fillRect(px + (tile * k) / 4 - tile * 0.03, py + tile * 0.1, tile * 0.06, tile * 0.8);
      }
    });
  }

  /** Step bar (steps left in the loop) and one dot per loop: ghosts in their colours, then you. */
  private drawHud(state: GameState): void {
    const { hud } = this.layout;
    const g = this.hudGfx.clear();
    const L = state.room.loopLength;
    const left = L - state.step;
    const barH = Math.max(8, Math.round(hud.h * 0.28));
    const barY = hud.y + hud.h * 0.2;
    const gap = Math.max(2, Math.round(hud.w / L / 8));
    const segW = (hud.w - gap * (L - 1)) / L;
    for (let i = 0; i < L; i++) {
      g.fillStyle(i < left ? THEME.hudFill : THEME.hudDim, i < left ? 1 : 0.6);
      g.fillRoundedRect(hud.x + i * (segW + gap), barY, segW, barH, Math.min(4, barH / 2));
    }
    const dotR = Math.max(5, Math.round(hud.h * 0.12));
    const dotY = barY + barH + dotR * 2;
    const loops = state.ghosts.length + 1;
    for (let i = 0; i < loops; i++) {
      const x = hud.x + dotR + i * dotR * 3;
      const live = i === loops - 1;
      g.fillStyle(live ? THEME.player : ghostColor(i), live ? 1 : 0.8).fillCircle(x, dotY, dotR);
    }
  }

  private makeActor(ghostIndex: number): Actor {
    const { tile } = this.layout;
    const start = tileCenter(this.layout, this.room.start);
    const container = this.scene.add.container(start.x, start.y);
    if (ghostIndex < 0) {
      const ring = this.scene.add.circle(0, 0, tile * 0.42, THEME.player, 0.18);
      const body = this.scene.add.circle(0, 0, tile * 0.3, THEME.player, 1);
      container.add([ring, body]);
      this.actorLayer.add(container);
      return { container, ring };
    }
    const color = ghostColor(ghostIndex);
    const body = this.scene.add.circle(0, 0, tile * 0.24, color, 0.75);
    body.setStrokeStyle(Math.max(1.5, tile * 0.03), color, 1);
    const label = this.scene.add
      .text(0, 0, String(ghostIndex + 1), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: `${Math.round(tile * 0.26)}px`,
        fontStyle: 'bold',
        color: '#14161c',
      })
      .setOrigin(0.5);
    container.add([body, label]);
    this.actorLayer.add(container);
    return { container };
  }

  /** Where each actor should be drawn, spreading actors that share a tile. */
  private actorTargets(state: GameState): { actor: Actor; x: number; y: number }[] {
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
      return { actor, x: c.x + offset.x * this.layout.tile, y: c.y + offset.y * this.layout.tile };
    });
  }
}
