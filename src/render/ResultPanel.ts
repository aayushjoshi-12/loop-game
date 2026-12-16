import Phaser from 'phaser';
import { starsFor } from '../core';
import { resultLine } from '../story/script';
import { DPR } from './dpr';
import { drawStar, iconButton, type IconId } from './icons';
import { sfx } from './sfx';
import { FONT, ghostColor } from './theme';

export type ResultAction = 'restart' | 'next' | 'menu' | 'video' | 'share' | 'watch' | 'ending';

const BUTTONS: Record<ResultAction, { icon: IconId; label: string; tip: string }> = {
  menu: { icon: 'menu', label: 'Rooms', tip: 'Rooms. Back to the room list.' },
  restart: { icon: 'restart', label: 'Retry', tip: 'Retry. Try for fewer loops.' },
  video: {
    icon: 'video',
    label: 'Replay',
    tip: 'Replay. Watch every Dave at once and save a video.',
  },
  share: { icon: 'share', label: 'Share', tip: 'Share. Dare a friend to beat your loop count.' },
  watch: { icon: 'watch', label: 'Theirs', tip: "Theirs. Watch your friend's solution." },
  next: { icon: 'next', label: 'Next', tip: 'Next room. (Enter)' },
  ending: { icon: 'next', label: 'The End', tip: 'See how it ends. (Enter)' },
};

/** Shown after a solve: headline, stars, loops vs par, a joke, and labelled buttons. */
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
    const w = Math.min(vw * 0.92, 520 * DPR);
    const h = Math.min(vh * 0.86, 440 * DPR);
    const cx = vw / 2;
    const cy = vh / 2;
    const top = cy - h / 2;
    this.root = scene.add.container(0, 0).setDepth(10);

    const shade = scene.add.rectangle(cx, cy, vw, vh, 0x0a0b12, 0.7).setInteractive();
    const card = scene.add.graphics();
    card.fillStyle(0x0e0f18, 1).fillRoundedRect(cx - w / 2 - 4, top - 4, w + 8, h + 14, 10 * DPR);
    card.fillStyle(0x22263a, 1).fillRoundedRect(cx - w / 2, top, w, h, 8 * DPR);
    card
      .lineStyle(3 * DPR, 0x2d3350, 1)
      .strokeRoundedRect(cx - w / 2 + 4, top + 4, w - 8, h - 8, 6 * DPR);
    this.root.add([shade, card]);

    const stars = starsFor(opts.loops, opts.par);
    const text = (y: number, s: string, size: number, color: string, bold = false) =>
      scene.add
        .text(cx, y, s, {
          fontFamily: FONT,
          fontSize: `${Math.round(size)}px`,
          color,
          fontStyle: bold ? 'bold' : 'normal',
          align: 'center',
          wordWrap: { width: w * 0.86 },
        })
        .setOrigin(0.5, 0);
    const base = Math.min(w, h * 1.4) / 20;
    this.root.add(text(top + h * 0.06, 'DAVE ESCAPED!', base * 1.6, '#7cffb2', true));

    const sg = scene.add.graphics();
    const r = base * 1.15;
    const starY = top + h * 0.3;
    for (let i = 0; i < 3; i++) drawStar(sg, cx + (i - 1) * r * 2.5, starY, r, i < stars);
    this.root.add(sg);
    sg.setScale(0.3).setPosition(cx * 0.7, starY * 0.7);
    scene.tweens.add({ targets: sg, scale: 1, x: 0, y: 0, duration: 380, ease: 'Back.Out' });
    sfx.win(stars);

    const loopWord = opts.loops === 1 ? 'loop' : 'loops';
    const parText =
      opts.target !== undefined
        ? `Your friend: ${opts.target}`
        : opts.par !== undefined
          ? `Par: ${opts.par}`
          : '';
    this.root.add(
      text(
        top + h * 0.42,
        `${opts.loops} ${loopWord}${parText ? `   ·   ${parText}` : ''}`,
        base * 1.05,
        '#f3f1ea',
        true,
      ),
    );

    // One Dave per loop: Past Daves tinted, then you.
    const size = Math.min(base * 2, (w * 0.8) / Math.max(1, opts.loops));
    const x0 = cx - ((opts.loops - 1) * size) / 2;
    for (let i = 0; i < opts.loops; i++) {
      const live = i === opts.loops - 1;
      const img = scene.add
        .image(x0 + i * size, top + h * 0.57, live ? 'dave' : 'ghost')
        .setDisplaySize(size * 0.95, size * 0.95);
      if (!live) img.setTint(ghostColor(i)).setAlpha(0.85);
      this.root.add(img);
    }
    this.root.add(text(top + h * 0.63, resultLine(stars), base * 0.78, '#a9b0c0'));

    const ids = opts.buttons;
    const bsize = Math.min(50 * DPR, h * 0.13, (w * 0.9) / (ids.length * 1.55));
    const by = top + h * 0.82;
    ids.forEach((id, i) => {
      const x = cx + (i - (ids.length - 1) / 2) * bsize * 1.55;
      const b = BUTTONS[id];
      this.root.add(
        iconButton(scene, x, by, bsize, b.icon, () => onPress(id), {
          label: b.label,
          tip: b.tip,
          primary: id === 'next' || id === 'ending',
        }),
      );
    });

    this.root.setAlpha(0);
    scene.tweens.add({ targets: this.root, alpha: 1, duration: 220 });
  }

  destroy(): void {
    this.root.destroy(true);
  }
}
