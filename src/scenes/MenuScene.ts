import Phaser from 'phaser';
import { isUnlocked, parseRoom, starsFor, type Progress } from '../core';
import { CAMPAIGN } from '../levels';
import { loadProgress } from '../platform/storage';
import { DPR } from '../render/dpr';
import { drawIcon, drawStar } from '../render/icons';
import { THEME } from '../render/theme';

/** Room select: numbered tiles with stars; locked rooms are dimmed. */
export class MenuScene extends Phaser.Scene {
  private progress!: Progress;
  private root?: Phaser.GameObjects.Container;

  constructor() {
    super('menu');
  }

  create(data: { browse?: boolean }): void {
    this.progress = loadProgress();
    // First launch: drop straight into room 1, no menu to read.
    if (!data.browse && Object.keys(this.progress.rooms).length === 0) {
      this.scene.start('play', { index: 0 });
      return;
    }
    this.build();
    this.scale.on('resize', this.build, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.build, this));
  }

  private build(): void {
    this.root?.destroy(true);
    this.root = this.add.container(0, 0);
    const { width: vw, height: vh } = this.scale;
    const n = CAMPAIGN.length;
    const cols = Math.max(2, Math.min(5, Math.floor(vw / (110 * DPR))));
    const rows = Math.ceil(n / cols);
    const cell = Math.min((vw * 0.9) / cols, (vh * 0.85) / rows, 120 * DPR);
    const x0 = (vw - cell * cols) / 2 + cell / 2;
    const y0 = (vh - cell * rows) / 2 + cell / 2;
    const order = CAMPAIGN.map((r) => r.id);

    CAMPAIGN.forEach((json, i) => {
      const x = x0 + (i % cols) * cell;
      const y = y0 + Math.floor(i / cols) * cell;
      const open = isUnlocked(order, i, this.progress);
      const best = this.progress.rooms[json.id]?.bestLoops;
      const size = cell * 0.82;
      const c = this.add.container(x, y);
      const bg = this.add.graphics();
      bg.fillStyle(best !== undefined ? THEME.wall : THEME.button, open ? 1 : 0.5);
      bg.fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.14);
      c.add(bg);
      if (open) {
        const label = this.add
          .text(0, -size * 0.1, String(i + 1), {
            fontFamily: 'system-ui, sans-serif',
            fontSize: `${Math.round(size * 0.34)}px`,
            fontStyle: 'bold',
            color: '#e8ecf4',
          })
          .setOrigin(0.5);
        const sg = this.add.graphics();
        const stars = best !== undefined ? starsFor(best, parseRoom(json).par) : 0;
        const r = size * 0.09;
        for (let k = 0; k < 3; k++) drawStar(sg, (k - 1) * r * 2.4, size * 0.27, r, k < stars);
        c.add([label, sg]);
        c.setSize(size, size);
        c.setInteractive();
        c.on('pointerup', () => this.scene.start('play', { index: i }));
      } else {
        const icon = this.add.graphics();
        drawIcon(icon, 'lock', size * 0.8, THEME.hudDim);
        c.add(icon);
      }
      this.root?.add(c);
    });
  }
}
