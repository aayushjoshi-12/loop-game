import Phaser from 'phaser';
import type { Layout } from './layout';
import { THEME } from './theme';

export type ControlId = 'wait' | 'undo' | 'restart';

/** Bottom row of icon buttons (no text): wait, undo, restart. */
export class Controls {
  private readonly root: Phaser.GameObjects.Container;
  private readonly buttons = new Map<ControlId, Phaser.GameObjects.Container>();

  constructor(scene: Phaser.Scene, layout: Layout, onPress: (id: ControlId) => void) {
    const { controls } = layout;
    const size = Math.round(Math.min(controls.h * 0.72, 72));
    const gap = size * 0.45;
    const ids: ControlId[] = ['undo', 'wait', 'restart'];
    const totalW = ids.length * size + (ids.length - 1) * gap;
    const x0 = controls.x + (controls.w - totalW) / 2 + size / 2;
    const y = controls.y + controls.h / 2;
    this.root = scene.add.container(0, 0);
    ids.forEach((id, i) => {
      const c = scene.add.container(x0 + i * (size + gap), y);
      const bg = scene.add.circle(0, 0, size / 2, THEME.button, 1);
      const icon = scene.add.graphics();
      drawIcon(icon, id, size);
      c.add([bg, icon]);
      c.setSize(size, size);
      c.setInteractive(
        new Phaser.Geom.Circle(size / 2, size / 2, size / 2),
        Phaser.Geom.Circle.Contains,
      );
      c.on('pointerdown', () => {
        c.setScale(0.9);
        onPress(id);
      });
      c.on('pointerup', () => c.setScale(1));
      c.on('pointerout', () => c.setScale(1));
      this.buttons.set(id, c);
      this.root.add(c);
    });
  }

  setEnabled(id: ControlId, enabled: boolean): void {
    this.buttons.get(id)?.setAlpha(enabled ? 1 : 0.35);
  }

  destroy(): void {
    this.root.destroy(true);
  }
}

function drawIcon(g: Phaser.GameObjects.Graphics, id: ControlId, size: number): void {
  const s = size * 0.22;
  const w = Math.max(2, size * 0.07);
  g.lineStyle(w, THEME.buttonIcon, 1);
  g.fillStyle(THEME.buttonIcon, 1);
  if (id === 'wait') {
    // Hourglass.
    g.beginPath();
    g.moveTo(-s, -s);
    g.lineTo(s, -s);
    g.lineTo(-s, s);
    g.lineTo(s, s);
    g.closePath();
    g.strokePath();
  } else if (id === 'undo') {
    // Arrow curling back to the left.
    g.beginPath();
    g.arc(s * 0.2, s * 0.15, s * 0.85, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(150), false);
    g.strokePath();
    g.fillTriangle(-s * 0.95, -s * 0.7, s * 0.25, -s * 1.25, s * 0.25, -s * 0.15);
  } else {
    // Circular arrow.
    g.beginPath();
    g.arc(0, 0, s, Phaser.Math.DegToRad(-60), Phaser.Math.DegToRad(250), false);
    g.strokePath();
    g.fillTriangle(s * 0.45, -s * 1.35, s * 0.55, -s * 0.35, s * 1.25, -s * 0.95);
  }
}
