import Phaser from 'phaser';
import {
  currentStreak,
  dailyNumber,
  isUnlocked,
  parseRoom,
  starsFor,
  type FriendLink,
  type Progress,
} from '../core';
import { CAMPAIGN, DAILY } from '../levels';
import { todayUtc } from '../platform/clock';
import { loadProfile, loadProgress, saveProfile } from '../platform/storage';
import { PALETTES, TRAIL_STARS, setPalette } from '../render/palettes';
import { ghostColor } from '../render/theme';
import { DPR } from '../render/dpr';
import { drawIcon, drawStar, iconButton } from '../render/icons';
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
    // A friend link opened the game: go straight to that room.
    const link = this.registry.get('pendingLink') as FriendLink | undefined;
    if (link) {
      this.registry.remove('pendingLink');
      this.scene.start('play', { friend: link });
      return;
    }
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
    const cols = Math.max(2, Math.min(6, Math.floor(vw / (100 * DPR))));
    const rows = Math.ceil(n / cols) + (DAILY.length > 0 ? 1 : 0);
    const cell = Math.min((vw * 0.94) / cols, (vh * 0.9) / rows, 110 * DPR);
    const x0 = (vw - cell * cols) / 2 + cell / 2;
    let y0 = (vh - cell * rows) / 2 + cell / 2;
    if (DAILY.length > 0) {
      this.buildDaily(vw / 2, y0, cell);
      y0 += cell;
    }
    const style = iconButton(this, vw - cell * 0.5, cell * 0.5, cell * 0.5, 'palette', () =>
      this.openStyles(),
    );
    this.root.add(style);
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

  /** Daily Loop button: calendar icon, today's number, and the current streak. */
  private buildDaily(cx: number, cy: number, cell: number): void {
    const today = todayUtc();
    const solved = this.progress.daily.results[String(today)] !== undefined;
    const streak = currentStreak(this.progress.daily, today);
    const size = cell * 0.7;
    const btn = iconButton(this, cx - size * 0.9, cy, size, 'daily', () =>
      this.scene.start('play', { daily: today }),
    );
    const text = (x: number, str: string, color: string, scale: number) =>
      this.add
        .text(x, cy, str, {
          fontFamily: 'system-ui, sans-serif',
          fontSize: `${Math.round(size * scale)}px`,
          fontStyle: 'bold',
          color,
        })
        .setOrigin(0, 0.5);
    const num = text(
      cx - size * 0.3,
      `#${dailyNumber(today)}`,
      solved ? '#7cffb2' : '#e8ecf4',
      0.42,
    );
    const parts: Phaser.GameObjects.GameObject[] = [btn, num];
    if (streak > 0) {
      const sx = num.x + num.width + size * 0.25;
      const flame = this.add.graphics();
      flame.fillStyle(0xff8a65, 1);
      flame.fillTriangle(
        sx,
        cy + size * 0.18,
        sx + size * 0.28,
        cy + size * 0.18,
        sx + size * 0.14,
        cy - size * 0.26,
      );
      flame.fillCircle(sx + size * 0.14, cy + size * 0.1, size * 0.14);
      parts.push(flame, text(sx + size * 0.36, String(streak), '#ff8a65', 0.36));
    }
    this.root?.add(parts);
  }

  /** Total stars across the campaign: unlocks palettes and the ghost trail. */
  private totalStars(): number {
    return CAMPAIGN.reduce((sum, json) => {
      const best = this.progress.rooms[json.id]?.bestLoops;
      return best === undefined ? sum : sum + starsFor(best, parseRoom(json).par);
    }, 0);
  }

  /** Cosmetics panel: palette swatches (locked ones show the stars needed) and a trail toggle. */
  private openStyles(): void {
    const { width: vw, height: vh } = this.scale;
    const stars = this.totalStars();
    const profile = loadProfile();
    const panel = this.add.container(0, 0).setDepth(10);
    const shade = this.add.rectangle(vw / 2, vh / 2, vw, vh, 0x14161c, 0.85).setInteractive();
    shade.on('pointerup', () => panel.destroy(true));
    panel.add(shade);
    const size = Math.min(vw / (PALETTES.length + 2), 90 * DPR);
    const items = [
      ...PALETTES.map((p) => ({ kind: 'palette' as const, p })),
      { kind: 'trail' as const },
    ];
    items.forEach((item, i) => {
      const x = vw / 2 + (i - (items.length - 1) / 2) * size * 1.25;
      const y = vh / 2;
      const need = item.kind === 'palette' ? item.p.stars : TRAIL_STARS;
      const open = stars >= need;
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      const selected = item.kind === 'palette' ? profile.palette === item.p.id : profile.trail;
      g.fillStyle(0x2b3040, 1).fillCircle(0, 0, size / 2);
      if (selected) g.lineStyle(3 * DPR, 0x7cffb2, 1).strokeCircle(0, 0, size / 2);
      if (item.kind === 'palette') {
        item.p.colors.slice(0, 3).forEach((col, k) => {
          const a = Phaser.Math.DegToRad(-90 + k * 120);
          g.fillStyle(col, open ? 1 : 0.3).fillCircle(
            Math.cos(a) * size * 0.16,
            Math.sin(a) * size * 0.16,
            size * 0.12,
          );
        });
      } else {
        drawIcon(g, 'trail', size, open ? ghostColor(0) : 0x4a5368);
      }
      c.add(g);
      if (!open) {
        c.add(
          this.add
            .text(0, size * 0.62, `★${need}`, {
              fontFamily: 'system-ui',
              fontSize: `${Math.round(size * 0.22)}px`,
              color: '#ffd54f',
            })
            .setOrigin(0.5, 0),
        );
      } else {
        c.setSize(size, size).setInteractive();
        c.on(
          'pointerup',
          (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
            e.stopPropagation();
            const cur = loadProfile();
            const next =
              item.kind === 'palette'
                ? { ...cur, palette: item.p.id }
                : { ...cur, trail: !cur.trail };
            saveProfile(next);
            setPalette(next.palette);
            panel.destroy(true);
            this.build();
            this.openStyles();
          },
        );
      }
      panel.add(c);
    });
    panel.add(
      this.add
        .text(vw / 2, vh / 2 - size * 1.1, `★ ${stars}`, {
          fontFamily: 'system-ui',
          fontSize: `${Math.round(size * 0.3)}px`,
          color: '#ffd54f',
        })
        .setOrigin(0.5),
    );
  }
}
