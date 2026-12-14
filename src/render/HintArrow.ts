import Phaser from 'phaser';
import type { Pos } from '../core';
import { tileCenter, type Layout } from './layout';
import { THEME } from './theme';

/** A bouncing arrow above a tile. The only tutorial: no text. */
export class HintArrow {
  private readonly arrow: Phaser.GameObjects.Graphics;
  private bounce: Phaser.Tweens.Tween | undefined;
  private target: Pos | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private layout: Layout,
  ) {
    this.arrow = scene.add.graphics().setDepth(5).setVisible(false);
    this.draw();
  }

  setLayout(layout: Layout): void {
    this.layout = layout;
    this.draw();
    this.pointAt(this.target);
  }

  pointAt(target: Pos | undefined): void {
    const same = target && this.target && target.x === this.target.x && target.y === this.target.y;
    if (same && this.arrow.visible) return;
    this.target = target;
    this.bounce?.stop();
    if (!target) {
      this.arrow.setVisible(false);
      return;
    }
    const c = tileCenter(this.layout, target);
    const y = c.y - this.layout.tile * 0.75;
    this.arrow.setPosition(c.x, y).setVisible(true).setAlpha(0);
    this.bounce = this.scene.tweens.add({
      targets: this.arrow,
      y: y + this.layout.tile * 0.18,
      alpha: 1,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  destroy(): void {
    this.bounce?.stop();
    this.arrow.destroy();
  }

  private draw(): void {
    const t = this.layout.tile;
    this.arrow.clear();
    this.arrow.fillStyle(THEME.exit, 1);
    this.arrow.fillTriangle(-t * 0.22, -t * 0.12, t * 0.22, -t * 0.12, 0, t * 0.2);
    this.arrow.fillRect(-t * 0.07, -t * 0.4, t * 0.14, t * 0.3);
  }
}
