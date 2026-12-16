import Phaser from 'phaser';
import { DPR } from './dpr';
import { iconButton, type IconId } from './icons';
import type { Layout } from './layout';
import { AUDIO_ICON, AUDIO_TIP, audioMode } from './audioSettings';

export type ControlId = 'menu' | 'undo' | 'wait' | 'restart' | 'hint' | 'share' | 'help' | 'sound';

const BOTTOM: readonly { id: ControlId; label: string; tip: string }[] = [
  { id: 'menu', label: 'Rooms', tip: 'Rooms. Back to the room list. (Esc)' },
  { id: 'undo', label: 'Undo Z', tip: 'Undo. Take back your last step. (Z or Backspace)' },
  { id: 'wait', label: 'Wait ␣', tip: 'Wait. Stand still for one step. (Space)' },
  { id: 'restart', label: 'Restart R', tip: 'Restart. Start the room over, no Past Daves. (R)' },
  { id: 'hint', label: 'Hint H', tip: 'Hint. Shows where the ideal Dave walks this loop. (H)' },
  {
    id: 'share',
    label: 'Share',
    tip: 'Share. Send a friend your Past Daves and dare them to finish the room.',
  },
];

/** Bottom row of labelled buttons, plus help and sound in the top-right corner. */
export class Controls {
  private readonly root: Phaser.GameObjects.Container;
  private readonly buttons = new Map<ControlId, Phaser.GameObjects.Container>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: Layout,
    private readonly onPress: (id: ControlId) => void,
  ) {
    this.root = scene.add.container(0, 0);
    this.build();
  }

  private build(): void {
    this.root.removeAll(true);
    this.buttons.clear();
    const { controls } = this.layout;
    const n = BOTTOM.length;
    const size = Math.round(
      Math.min(controls.h * 0.56, 60 * DPR, (controls.w * 0.94) / (n + (n - 1) * 0.5)),
    );
    const gap = size * 0.5;
    const totalW = n * size + (n - 1) * gap;
    const x0 = controls.x + (controls.w - totalW) / 2 + size / 2;
    const y = controls.y + controls.h * 0.4;
    BOTTOM.forEach(({ id, label, tip }, i) => {
      const c = iconButton(
        this.scene,
        x0 + i * (size + gap),
        y,
        size,
        id as IconId,
        () => this.onPress(id),
        { label, tip },
      );
      this.buttons.set(id, c);
      this.root.add(c);
    });
    const small = Math.round(Math.min(size * 0.8, 44 * DPR));
    const vw = this.scene.scale.width;
    const top = small / 2 + 10 * DPR;
    const mode = audioMode();
    const corner: { id: ControlId; icon: IconId; tip: string }[] = [
      { id: 'help', icon: 'help', tip: 'How to play. Controls and rules. (?)' },
      { id: 'sound', icon: AUDIO_ICON[mode], tip: AUDIO_TIP[mode] },
    ];
    corner.forEach(({ id, icon, tip }, i) => {
      const c = iconButton(
        this.scene,
        vw - small / 2 - 10 * DPR - i * (small + 10 * DPR),
        top,
        small,
        icon,
        () => this.onPress(id),
        { tip },
      );
      this.buttons.set(id, c);
      this.root.add(c);
    });
  }

  /** Redraw (e.g. after the sound toggle changes its icon). */
  refresh(): void {
    const alphas = new Map([...this.buttons].map(([k, b]) => [k, b.alpha]));
    this.build();
    for (const [k, a] of alphas) this.buttons.get(k)?.setAlpha(a);
  }

  setEnabled(id: ControlId, enabled: boolean): void {
    this.buttons.get(id)?.setAlpha(enabled ? 1 : 0.35);
  }

  destroy(): void {
    this.root.destroy(true);
  }
}
