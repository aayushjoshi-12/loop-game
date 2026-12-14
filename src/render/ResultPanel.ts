import Phaser from 'phaser';
import { starsFor } from '../core';
import { DPR } from './dpr';
import { drawStar, iconButton } from './icons';
import { THEME, ghostColor } from './theme';

export type ResultAction = 'restart' | 'next' | 'menu' | 'video' | 'share' | 'watch';

/** Shown after a solve: stars, one dot per loop used, and retry / menu / next buttons. */
export class ResultPanel {
  private readonly root: Phaser.GameObjects.Container;

  constructor(
    scene: Phaser.Scene,
    opts: {
      loops: number;
      par: number | undefined;
      buttons: readonly ResultAction[];
      /** A friend's loop count to compare against ("Beat my loops"). */
      target?: number;
    },
    onPress: (a: ResultAction) => void,
  ) {
    const { width: vw, height: vh } = scene.scale;
    const w = Math.min(vw * 0.86, 420 * DPR);
    const h = Math.min(vh * 0.5, 300 * DPR);
    const cx = vw / 2;
    const cy = vh / 2;
    this.root = scene.add.container(0, 0).setDepth(10);

    const shade = scene.add.rectangle(cx, cy, vw, vh, THEME.bg, 0.6).setInteractive();
    const card = scene.add.graphics();
    card.fillStyle(THEME.floor, 0.98).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 18 * DPR);
    card
      .lineStyle(2 * DPR, THEME.floorLine, 1)
      .strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 18 * DPR);
    this.root.add([shade, card]);

    const stars = starsFor(opts.loops, opts.par);
    const sg = scene.add.graphics();
    const r = Math.min(w, h) * 0.1;
    for (let i = 0; i < 3; i++) drawStar(sg, cx + (i - 1) * r * 2.4, cy - h * 0.26, r, i < stars);
    this.root.add(sg);

    // One dot per loop used, ghost colours then white for the final (live) loop.
    const dg = scene.add.graphics();
    const dr = Math.max(5, r * 0.3);
    const x0 = cx - ((opts.loops - 1) * dr * 3) / 2;
    for (let i = 0; i < opts.loops; i++) {
      const last = i === opts.loops - 1;
      dg.fillStyle(last ? THEME.player : ghostColor(i), 1).fillCircle(x0 + i * dr * 3, cy, dr);
    }
    this.root.add(dg);
    const compare =
      opts.target ?? (opts.par !== undefined && opts.loops > opts.par ? opts.par : undefined);
    if (compare !== undefined) {
      // Outline dots: the friend's loops, or par when you used more.
      const pg = scene.add.graphics();
      const px0 = cx - ((compare - 1) * dr * 3) / 2;
      for (let i = 0; i < compare; i++)
        pg.lineStyle(2, THEME.star, 0.8).strokeCircle(px0 + i * dr * 3, cy + dr * 3, dr * 0.7);
      this.root.add(pg);
    }

    const ids = opts.buttons;
    const size = Math.min(64 * DPR, h * 0.22, (w * 0.9) / (ids.length * 1.5));
    const by = cy + h * 0.3;
    ids.forEach((id, i) => {
      const x = cx + (i - (ids.length - 1) / 2) * size * 1.5;
      this.root.add(iconButton(scene, x, by, size, id, () => onPress(id)));
    });

    this.root.setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 220 });
  }

  destroy(): void {
    this.root.destroy(true);
  }
}
