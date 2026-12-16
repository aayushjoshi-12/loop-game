import Phaser from 'phaser';
import { hideTip, showTip } from '../ui/Tooltip';
import { isMouse } from './icons';
import { sfx, unlockAudio } from './sfx';
import { FONT } from './theme';

/** A wide pixel-style button with a text label. */
export function textButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onPress: () => void,
  opts: { width?: number; size?: number; primary?: boolean; tip?: string } = {},
): Phaser.GameObjects.Container {
  const fs = opts.size ?? 24;
  const t = scene.add
    .text(0, -fs * 0.08, label, {
      fontFamily: FONT,
      fontSize: `${fs}px`,
      color: '#f3f1ea',
      fontStyle: 'bold',
    })
    .setOrigin(0.5);
  const w = opts.width ?? t.width + fs * 2;
  const h = fs * 2.1;
  const r = fs * 0.35;
  const face = opts.primary ? 0x2f9e6a : 0x3a4166;
  const bg = scene.add.graphics();
  const draw = (hover: boolean) => {
    bg.clear();
    bg.fillStyle(0x0e0f18, 1).fillRoundedRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 10, r);
    bg.fillStyle(face, 1).fillRoundedRect(-w / 2, -h / 2, w, h, r);
    bg.fillStyle(0x000000, 0.3).fillRoundedRect(-w / 2, h * 0.28, w, h * 0.22, {
      tl: 0,
      tr: 0,
      bl: r,
      br: r,
    });
    bg.fillStyle(0xffffff, hover ? 0.22 : 0.1).fillRoundedRect(
      -w / 2 + 4,
      -h / 2 + 4,
      w - 8,
      h * 0.18,
      r * 0.5,
    );
  };
  draw(false);
  const c = scene.add.container(x, y, [bg, t]);
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerover', (p: Phaser.Input.Pointer) => {
    draw(true);
    if (opts.tip && isMouse(p)) {
      const ev = p.event as MouseEvent;
      showTip(opts.tip, ev.clientX, ev.clientY, c);
    }
  });
  c.on('pointerout', () => {
    draw(false);
    c.setScale(1);
    hideTip(c);
  });
  c.on(
    'pointerdown',
    (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      c.setScale(0.96);
    },
  );
  c.on('pointerup', () => {
    c.setScale(1);
    unlockAudio();
    sfx.click();
    onPress();
  });
  c.once('destroy', () => hideTip(c));
  return c;
}
