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
import { DPR } from '../render/dpr';
import { drawIcon, drawStar, iconButton, isMouse } from '../render/icons';
import { PALETTES, TRAIL_STARS, setPalette } from '../render/palettes';
import { AUDIO_ICON, AUDIO_TIP, audioMode, cycleAudio } from '../render/audioSettings';
import { music } from '../render/music';
import { FONT, ghostColor } from '../render/theme';
import { CHAPTERS, roomStory } from '../story/script';
import { showHowTo } from '../ui/screens';
import { hideTip, showTip } from '../ui/Tooltip';

/** Room list grouped by chapter, with stars, locks, the Daily Loop and settings. */
export class MenuScene extends Phaser.Scene {
  private progress!: Progress;
  private root?: Phaser.GameObjects.Container;

  constructor() {
    super('menu');
  }

  create(): void {
    music.setMood('title');
    this.progress = loadProgress();
    const link = this.registry.get('pendingLink') as FriendLink | undefined;
    if (link) {
      this.registry.remove('pendingLink');
      this.scene.start('play', { friend: link });
      return;
    }
    this.build();
    this.scale.on('resize', this.build, this);
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start('title'));
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.build, this);
      hideTip('any');
    });
  }

  private build(): void {
    this.root?.destroy(true);
    this.root = this.add.container(0, 0);
    const { width: vw, height: vh } = this.scale;
    this.backdrop(vw, vh);
    const order = CAMPAIGN.map((r) => r.id);
    const pad = 14 * DPR;
    const headerH = Math.min(90 * DPR, vh * 0.13);

    // Header: home, title, total stars; help / sound / styles on the right.
    const small = Math.round(Math.min(44 * DPR, headerH * 0.55));
    this.root.add(
      iconButton(
        this,
        pad + small / 2,
        pad + small / 2,
        small,
        'home',
        () => this.scene.start('title'),
        {
          tip: 'Title screen. (Esc)',
        },
      ),
    );
    const right = [
      { icon: 'help' as const, tip: 'How to play.', fn: () => void showHowTo(this.reached()) },
      {
        icon: AUDIO_ICON[audioMode()],
        tip: AUDIO_TIP[audioMode()],
        fn: () => {
          cycleAudio();
          this.build();
        },
      },
      {
        icon: 'palette' as const,
        tip: 'Styles. Past Dave colours and trails, unlocked with stars.',
        fn: () => this.openStyles(),
      },
    ];
    right.forEach((b, i) =>
      this.root?.add(
        iconButton(
          this,
          vw - pad - small / 2 - i * (small + 10 * DPR),
          pad + small / 2,
          small,
          b.icon,
          b.fn,
          { tip: b.tip },
        ),
      ),
    );
    const titleSize = Math.round(Math.min(36 * DPR, headerH * 0.42));
    this.root.add(
      this.add
        .text(vw / 2, pad + small / 2, 'ROOMS', {
          fontFamily: FONT,
          fontSize: `${titleSize}px`,
          fontStyle: 'bold',
          color: '#ffd54f',
          stroke: '#1c1a26',
          strokeThickness: 5,
        })
        .setOrigin(0.5),
    );
    const stars = this.totalStars();
    this.root.add(
      this.add
        .text(vw / 2, pad + small / 2 + titleSize * 0.75, `★ ${stars} / ${CAMPAIGN.length * 3}`, {
          fontFamily: FONT,
          fontSize: `${Math.round(titleSize * 0.45)}px`,
          color: '#a9b0c0',
        })
        .setOrigin(0.5, 0),
    );

    // Grid: Daily Loop row, then one block per chapter.
    const cols = Math.max(4, Math.min(10, Math.floor((vw - pad * 2) / (78 * DPR))));
    const chapterRows = CHAPTERS.map((c, i) => {
      const end = CHAPTERS[i + 1]?.start ?? CAMPAIGN.length;
      return Math.ceil((end - c.start) / cols);
    });
    const labelH = 0.5;
    const units =
      chapterRows.reduce((a, b) => a + b, 0) + CHAPTERS.length * labelH + (DAILY.length ? 1 : 0);
    const cell = Math.min((vw - pad * 2) / cols, (vh - headerH - pad * 2) / units, 96 * DPR);
    const x0 = (vw - cell * cols) / 2 + cell / 2;
    let y = headerH + pad + cell / 2;
    if (DAILY.length > 0) {
      this.buildDaily(vw / 2, y, cell);
      y += cell;
    }
    CHAPTERS.forEach((ch, ci) => {
      const end = CHAPTERS[ci + 1]?.start ?? CAMPAIGN.length;
      this.root?.add(
        this.add
          .text(
            x0 - cell / 2 + cell * 0.08,
            y - cell / 2 + cell * labelH * 0.5,
            ch.title.toUpperCase(),
            {
              fontFamily: FONT,
              fontSize: `${Math.round(cell * 0.2)}px`,
              color: '#7cffb2',
            },
          )
          .setOrigin(0, 0.5),
      );
      y += cell * labelH;
      for (let i = ch.start; i < end; i++) {
        const k = i - ch.start;
        this.roomTile(i, x0 + (k % cols) * cell, y + Math.floor(k / cols) * cell, cell, order);
      }
      y += (chapterRows[ci] ?? 1) * cell;
    });
  }

  private backdrop(vw: number, vh: number): void {
    const t = 64 * DPR;
    const g = this.add.container(0, 0).setAlpha(0.35);
    for (let y = 0; y < vh / t + 1; y++)
      for (let x = 0; x < vw / t + 1; x++)
        g.add(
          this.add
            .image(x * t, y * t, (x + y) % 2 ? 'carpet1' : 'carpet0')
            .setOrigin(0)
            .setDisplaySize(t, t),
        );
    const shade = this.add.rectangle(vw / 2, vh / 2, vw, vh, 0x0a0b12, 0.5);
    this.root?.add([g, shade]);
  }

  private roomTile(i: number, x: number, y: number, cell: number, order: string[]): void {
    const json = CAMPAIGN[i];
    if (!json) return;
    const open = isUnlocked(order, i, this.progress);
    const best = this.progress.rooms[json.id]?.bestLoops;
    const size = cell * 0.84;
    const c = this.add.container(x, y);
    const bg = this.add.graphics();
    const face = best !== undefined ? 0x2f6e58 : open ? 0x3a4166 : 0x23263a;
    const draw = (hover: boolean) => {
      bg.clear();
      bg.fillStyle(0x0e0f18, 1).fillRoundedRect(
        -size / 2 - 3,
        -size / 2 - 3,
        size + 6,
        size + 9,
        size * 0.14,
      );
      bg.fillStyle(face, 1).fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.12);
      bg.fillStyle(0x000000, 0.25).fillRoundedRect(-size / 2, size * 0.3, size, size * 0.2, {
        tl: 0,
        tr: 0,
        bl: size * 0.12,
        br: size * 0.12,
      });
      if (hover)
        bg.fillStyle(0xffffff, 0.12).fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.12);
    };
    draw(false);
    c.add(bg);
    const story = roomStory(json.id, json.name);
    if (open) {
      c.add(
        this.add
          .text(0, -size * 0.1, String(i + 1), {
            fontFamily: FONT,
            fontSize: `${Math.round(size * 0.38)}px`,
            fontStyle: 'bold',
            color: '#f3f1ea',
          })
          .setOrigin(0.5),
      );
      const sg = this.add.graphics();
      const stars = best !== undefined ? starsFor(best, parseRoom(json).par) : 0;
      const r = size * 0.09;
      for (let k = 0; k < 3; k++) drawStar(sg, (k - 1) * r * 2.4, size * 0.27, r, k < stars);
      c.add(sg);
      c.setSize(size, size).setInteractive({ useHandCursor: true });
      c.on('pointerup', () => this.scene.start('play', { index: i }));
    } else {
      const icon = this.add.graphics();
      drawIcon(icon, 'lock', size * 0.8, 0x4a5368);
      c.add(icon);
      c.setSize(size, size).setInteractive();
    }
    const tip = open
      ? `${i + 1}. ${story.title}. ${best !== undefined ? `Best: ${best} loop${best === 1 ? '' : 's'}.` : 'Not solved yet.'} ${story.memo}`
      : `Locked. Solve room ${i} first.`;
    c.on('pointerover', (p: Phaser.Input.Pointer) => {
      draw(true);
      if (isMouse(p))
        showTip(tip, (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY, c);
    });
    c.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (isMouse(p))
        showTip(tip, (p.event as MouseEvent).clientX, (p.event as MouseEvent).clientY, c);
    });
    c.on('pointerout', () => {
      draw(false);
      hideTip(c);
    });
    this.root?.add(c);
  }

  /** Daily Loop button: calendar, today's number, and the current streak. */
  private buildDaily(cx: number, cy: number, cell: number): void {
    const today = todayUtc();
    const solved = this.progress.daily.results[String(today)] !== undefined;
    const streak = currentStreak(this.progress.daily, today);
    const size = cell * 0.62;
    const btn = iconButton(
      this,
      cx - size * 1.4,
      cy,
      size,
      'daily',
      () => this.scene.start('play', { daily: today }),
      {
        primary: !solved,
        tip: `Daily Loop #${dailyNumber(today)}. One new room a day, the same for everyone. ${solved ? 'Solved today!' : 'Not solved yet.'}${streak > 0 ? ` Streak: ${streak} day${streak === 1 ? '' : 's'} (one missed day is forgiven).` : ''}`,
      },
    );
    const label = this.add
      .text(cx - size * 0.7, cy, `Daily Loop #${dailyNumber(today)}${solved ? ' ✓' : ''}`, {
        fontFamily: FONT,
        fontSize: `${Math.round(size * 0.4)}px`,
        fontStyle: 'bold',
        color: solved ? '#7cffb2' : '#f3f1ea',
      })
      .setOrigin(0, 0.5);
    const parts: Phaser.GameObjects.GameObject[] = [btn, label];
    if (streak > 0) {
      parts.push(
        this.add
          .text(label.x + label.width + size * 0.3, cy, `🔥 ${streak}`, {
            fontFamily: FONT,
            fontSize: `${Math.round(size * 0.36)}px`,
            color: '#ff8a65',
          })
          .setOrigin(0, 0.5),
      );
    }
    this.root?.add(parts);
  }

  private reached(): { box: boolean; oneway: boolean; laser: boolean } {
    const solvedFrom = (start: number) =>
      CAMPAIGN.slice(Math.max(0, start - 1)).some((r) => this.progress.rooms[r.id] !== undefined);
    return { box: solvedFrom(10), oneway: solvedFrom(17), laser: solvedFrom(23) };
  }

  /** Total stars across the campaign: unlocks palettes and the ghost trail. */
  private totalStars(): number {
    return CAMPAIGN.reduce((sum, json) => {
      const best = this.progress.rooms[json.id]?.bestLoops;
      return best === undefined ? sum : sum + starsFor(best, parseRoom(json).par);
    }, 0);
  }

  /** Styles panel: Past Dave colour palettes (locked ones show stars needed) and a trail toggle. */
  private openStyles(): void {
    const { width: vw, height: vh } = this.scale;
    const stars = this.totalStars();
    const profile = loadProfile();
    const panel = this.add.container(0, 0).setDepth(10);
    const shade = this.add.rectangle(vw / 2, vh / 2, vw, vh, 0x0a0b12, 0.88).setInteractive();
    shade.on('pointerup', () => panel.destroy(true));
    panel.add(shade);
    const size = Math.min(vw / (PALETTES.length + 2.5), 96 * DPR);
    panel.add(
      this.add
        .text(vw / 2, vh / 2 - size * 1.5, 'STYLES', {
          fontFamily: FONT,
          fontSize: `${Math.round(size * 0.4)}px`,
          fontStyle: 'bold',
          color: '#ffd54f',
        })
        .setOrigin(0.5),
    );
    panel.add(
      this.add
        .text(vw / 2, vh / 2 - size * 1.05, `You have ★ ${stars}. Tap outside to close.`, {
          fontFamily: FONT,
          fontSize: `${Math.round(size * 0.2)}px`,
          color: '#a9b0c0',
        })
        .setOrigin(0.5),
    );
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
      g.fillStyle(0x2d3350, 1).fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.15);
      if (selected)
        g.lineStyle(4 * DPR, 0x7cffb2, 1).strokeRoundedRect(
          -size / 2,
          -size / 2,
          size,
          size,
          size * 0.15,
        );
      c.add(g);
      if (item.kind === 'palette') {
        item.p.colors.slice(0, 3).forEach((col, k) => {
          const img = this.add
            .image((k - 1) * size * 0.26, 0, 'ghost')
            .setDisplaySize(size * 0.42, size * 0.42)
            .setTint(col)
            .setAlpha(open ? 1 : 0.3);
          c.add(img);
        });
      } else {
        const ig = this.add.graphics();
        drawIcon(ig, 'trail', size, open ? ghostColor(0) : 0x4a5368);
        c.add(ig);
      }
      const name = item.kind === 'palette' ? item.p.id : 'trail';
      c.add(
        this.add
          .text(0, size * 0.62, open ? name : `★${need}`, {
            fontFamily: FONT,
            fontSize: `${Math.round(size * 0.2)}px`,
            color: open ? '#f3f1ea' : '#ffd54f',
          })
          .setOrigin(0.5, 0),
      );
      if (open) {
        c.setSize(size, size).setInteractive({ useHandCursor: true });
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
  }
}
