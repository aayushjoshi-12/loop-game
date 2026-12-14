import Phaser from 'phaser';
import { DPR } from './dpr';
import { iconButton } from './icons';
import type { Layout } from './layout';

export type ControlId = 'menu' | 'undo' | 'wait' | 'restart' | 'hint' | 'share';

/** Bottom row of icon buttons (no text). */
export class Controls {
  private readonly root: Phaser.GameObjects.Container;
  private readonly buttons = new Map<ControlId, Phaser.GameObjects.Container>();

  constructor(scene: Phaser.Scene, layout: Layout, onPress: (id: ControlId) => void) {
    const { controls } = layout;
    const ids: ControlId[] = ['menu', 'undo', 'wait', 'restart', 'hint', 'share'];
    const size = Math.round(
      Math.min(
        controls.h * 0.72,
        72 * DPR,
        (controls.w * 0.94) / (ids.length + (ids.length - 1) * 0.45),
      ),
    );
    const gap = size * 0.45;
    const totalW = ids.length * size + (ids.length - 1) * gap;
    const x0 = controls.x + (controls.w - totalW) / 2 + size / 2;
    const y = controls.y + controls.h / 2;
    this.root = scene.add.container(0, 0);
    ids.forEach((id, i) => {
      const c = iconButton(scene, x0 + i * (size + gap), y, size, id, () => onPress(id));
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
