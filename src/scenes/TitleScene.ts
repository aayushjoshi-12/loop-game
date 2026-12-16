import Phaser from 'phaser';
import type { FriendLink } from '../core';
import { CAMPAIGN } from '../levels';
import { loadProgress } from '../platform/storage';
import { DPR } from '../render/dpr';
import { iconButton } from '../render/icons';
import { AUDIO_ICON, AUDIO_TIP, audioMode, cycleAudio } from '../render/audioSettings';
import { music } from '../render/music';
import { textButton } from '../render/textButton';
import { FONT, ghostColor } from '../render/theme';
import { showHowTo } from '../ui/screens';

/**
 * Title screen: the logo, a parade of Daves walking in a loop toward the elevator, and Play /
 * Rooms / How to play. Friend links skip straight into their room.
 */
export class TitleScene extends Phaser.Scene {
  private root?: Phaser.GameObjects.Container;

  constructor() {
    super('title');
  }

  create(): void {
    music.setMood('title');
    music.start();
    const link = this.registry.get('pendingLink') as FriendLink | undefined;
    if (link) {
      this.registry.remove('pendingLink');
      this.scene.start('play', { friend: link });
      return;
    }
    this.build();
    this.scale.on('resize', this.build, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.build, this));
    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
  }

  /** Continue at the first unsolved room (room 1 on a fresh start). */
  private play(): void {
    const p = loadProgress();
    const at = CAMPAIGN.findIndex((r) => p.rooms[r.id] === undefined);
    this.scene.start('play', { index: at < 0 ? CAMPAIGN.length - 1 : at });
  }

  private build(): void {
    this.tweens.killAll();
    this.time.removeAllEvents();
    this.root?.destroy(true);
    const { width: vw, height: vh } = this.scale;
    const root = this.add.container(0, 0);
    this.root = root;
    const tile = Math.round(Math.max(48, Math.min(vw, vh) / 9) / 16) * 16;

    // Office floor backdrop, slowly drifting.
    const floor = this.add.container(0, 0);
    for (let y = -1; y < vh / tile + 1; y++)
      for (let x = -1; x < vw / tile + 1; x++)
        floor.add(
          this.add
            .image(x * tile, y * tile, (x + y) % 2 === 0 ? 'carpet0' : 'carpet1')
            .setOrigin(0)
            .setDisplaySize(tile, tile),
        );
    floor.setAlpha(0.55);
    root.add(floor);
    this.tweens.add({ targets: floor, x: -tile * 2, y: -tile * 2, duration: 12000, repeat: -1 });
    const vignette = this.add.graphics();
    vignette.fillStyle(0x0a0b12, 0.55).fillRect(0, 0, vw, vh);
    root.add(vignette);

    // A wall strip with decorations behind the parade.
    const wallY = vh * 0.62;
    for (let x = 0; x < vw / tile + 1; x++) {
      root.add(
        this.add
          .image(x * tile, wallY, 'wall_front')
          .setOrigin(0, 1)
          .setDisplaySize(tile, tile),
      );
      const deco = ['window', 'poster', 'clock', 'plant', 'window', 'cooler'][x % 6];
      if (x % 2 === 1)
        root.add(
          this.add
            .image(x * tile, wallY, `decor_${deco}`)
            .setOrigin(0, 1)
            .setDisplaySize(tile, tile),
        );
    }
    const lane = this.add.graphics();
    lane.fillStyle(0x3d4b66, 1).fillRect(0, wallY, vw, tile * 1.1);
    lane.fillStyle(0x000000, 0.3).fillRect(0, wallY, vw, tile * 0.18);
    root.add(lane);
    const elevator = this.add
      .image(vw - tile * 1.2, wallY + tile * 0.5, 'elevator')
      .setDisplaySize(tile * 1.1, tile * 1.1);
    root.add(elevator);

    // The parade: Dave and three Past Daves walk to the elevator, then rewind. Forever.
    const daves: Phaser.GameObjects.Image[] = [];
    for (let i = 3; i >= 0; i--) {
      const live = i === 0;
      const d = this.add
        .image(-tile, wallY + tile * 0.42, live ? 'dave' : 'ghost')
        .setDisplaySize(tile, tile);
      if (!live) d.setTint(ghostColor(i - 1)).setAlpha(0.85);
      daves.push(d);
      root.add(d);
    }
    const walk = () => {
      daves.forEach((d, i) => {
        const live = i === daves.length - 1;
        d.setPosition(-tile * (1 + (daves.length - 1 - i) * 0.9), wallY + tile * 0.42).setAlpha(
          live ? 1 : 0.85,
        );
        this.tweens.add({
          targets: d,
          x: vw - tile * 1.2,
          duration: 5200,
          ease: 'Linear',
          onUpdate: () => {
            const step = Math.floor(d.x / (tile * 0.35)) % 2 === 0;
            d.setTexture(live ? (step ? 'dave' : 'dave_step') : step ? 'ghost' : 'ghost_step');
          },
          onComplete: () => {
            elevator.setTexture('elevator_open');
            this.tweens.add({ targets: d, alpha: 0, duration: 250 });
          },
        });
      });
      this.time.delayedCall(6200, () => {
        elevator.setTexture('elevator');
        walk();
      });
    };
    walk();

    // Logo.
    const big = Math.round(Math.min(vw * 0.22, vh * 0.2));
    const logo = this.add
      .text(vw / 2, vh * 0.2, 'LOOP', {
        fontFamily: FONT,
        fontSize: `${big}px`,
        fontStyle: 'bold',
        color: '#ffd54f',
        stroke: '#1c1a26',
        strokeThickness: Math.round(big * 0.09),
        shadow: {
          offsetX: 0,
          offsetY: Math.round(big * 0.08),
          color: '#000000',
          blur: 0,
          fill: true,
          stroke: true,
        },
      })
      .setOrigin(0.5);
    root.add(logo);
    this.tweens.add({
      targets: logo,
      y: logo.y - big * 0.04,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    const sub = Math.round(Math.max(15, big * 0.14));
    root.add(
      this.add
        .text(vw / 2, vh * 0.2 + big * 0.62, 'Leaving work is a team effort. The team is you.', {
          fontFamily: FONT,
          fontSize: `${sub}px`,
          color: '#f3f1ea',
          align: 'center',
          wordWrap: { width: vw * 0.9 },
        })
        .setOrigin(0.5, 0),
    );

    // Buttons.
    const fresh = Object.keys(loadProgress().rooms).length === 0;
    const fs = Math.round(Math.max(18, Math.min(28, vw / 30)) * (DPR > 1 ? 1.4 : 1));
    const bw = fs * 9;
    const by = vh * 0.76;
    root.add(
      textButton(this, vw / 2, by, fresh ? 'Clock out' : 'Continue', () => this.play(), {
        width: bw,
        size: fs,
        primary: true,
        tip: fresh ? 'Start the game. (Enter)' : 'Back to your first unsolved room. (Enter)',
      }),
    );
    const row = by + fs * 2.9;
    root.add(
      textButton(this, vw / 2 - bw * 0.27, row, 'Rooms', () => this.scene.start('menu'), {
        width: bw * 0.5,
        size: fs * 0.8,
        tip: 'Pick any room you have unlocked, or the Daily Loop.',
      }),
    );
    root.add(
      textButton(
        this,
        vw / 2 + bw * 0.27,
        row,
        'How to play',
        () => void showHowTo({ box: true, oneway: true, laser: true }),
        { width: bw * 0.5, size: fs * 0.8, tip: 'Controls and rules.' },
      ),
    );

    const small = Math.round(40 * DPR);
    const sound = iconButton(
      this,
      vw - small / 2 - 10 * DPR,
      small / 2 + 10 * DPR,
      small,
      AUDIO_ICON[audioMode()],
      () => {
        cycleAudio();
        this.build();
      },
      { tip: AUDIO_TIP[audioMode()] },
    );
    root.add(sound);
    root.add(
      this.add
        .text(10 * DPR, vh - 10 * DPR, 'Friday · 4:59 PM · v0.1', {
          fontFamily: FONT,
          fontSize: `${Math.round(13 * DPR)}px`,
          color: '#6b7390',
        })
        .setOrigin(0, 1),
    );
  }
}
