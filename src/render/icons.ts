import Phaser from 'phaser';
import { hideTip, showTip } from '../ui/Tooltip';
import { sfx, unlockAudio } from './sfx';
import { FONT, THEME } from './theme';

export type IconId =
  | 'wait'
  | 'undo'
  | 'restart'
  | 'next'
  | 'menu'
  | 'lock'
  | 'video'
  | 'share'
  | 'watch'
  | 'daily'
  | 'hint'
  | 'palette'
  | 'trail'
  | 'help'
  | 'sound'
  | 'mute'
  | 'sfx'
  | 'home';

/** Draw a text-free icon centred at (0,0) for a button of the given size. */
export function drawIcon(
  g: Phaser.GameObjects.Graphics,
  id: IconId,
  size: number,
  color: number = THEME.buttonIcon,
): void {
  const s = size * 0.22;
  const w = Math.max(2, size * 0.07);
  const deg = Phaser.Math.DegToRad;
  g.lineStyle(w, color, 1);
  g.fillStyle(color, 1);
  switch (id) {
    case 'wait': // hourglass
      g.beginPath();
      g.moveTo(-s, -s);
      g.lineTo(s, -s);
      g.lineTo(-s, s);
      g.lineTo(s, s);
      g.closePath();
      g.strokePath();
      break;
    case 'undo': // arrow curling back
      g.beginPath();
      g.arc(s * 0.2, s * 0.15, s * 0.85, deg(-90), deg(150), false);
      g.strokePath();
      g.fillTriangle(-s * 0.95, -s * 0.7, s * 0.25, -s * 1.25, s * 0.25, -s * 0.15);
      break;
    case 'restart': // circular arrow
      g.beginPath();
      g.arc(0, 0, s, deg(-60), deg(250), false);
      g.strokePath();
      g.fillTriangle(s * 0.45, -s * 1.35, s * 0.55, -s * 0.35, s * 1.25, -s * 0.95);
      break;
    case 'next': // play triangle with bar
      g.fillTriangle(-s * 0.8, -s, -s * 0.8, s, s * 0.6, 0);
      g.fillRect(s * 0.65, -s, w * 1.2, s * 2);
      break;
    case 'menu': // 2x2 grid
      for (const dx of [-1, 1])
        for (const dy of [-1, 1])
          g.fillRoundedRect(
            dx * s * 0.55 - s * 0.4,
            dy * s * 0.55 - s * 0.4,
            s * 0.8,
            s * 0.8,
            s * 0.15,
          );
      break;
    case 'video': // camera
      g.fillRoundedRect(-s * 1.1, -s * 0.7, s * 1.5, s * 1.4, s * 0.25);
      g.fillTriangle(s * 0.5, 0, s * 1.15, -s * 0.6, s * 1.15, s * 0.6);
      break;
    case 'share': // arrow out of a tray
      g.beginPath();
      g.moveTo(0, s * 0.5);
      g.lineTo(0, -s * 1.1);
      g.strokePath();
      g.fillTriangle(-s * 0.55, -s * 0.55, s * 0.55, -s * 0.55, 0, -s * 1.25);
      g.beginPath();
      g.moveTo(-s * 0.95, -s * 0.1);
      g.lineTo(-s * 0.95, s * 1.05);
      g.lineTo(s * 0.95, s * 1.05);
      g.lineTo(s * 0.95, -s * 0.1);
      g.strokePath();
      break;
    case 'watch': // eye
      g.beginPath();
      g.arc(0, s * 0.9, s * 1.35, deg(225), deg(315), false);
      g.strokePath();
      g.beginPath();
      g.arc(0, -s * 0.9, s * 1.35, deg(45), deg(135), false);
      g.strokePath();
      g.fillCircle(0, 0, s * 0.38);
      break;
    case 'daily': // calendar
      g.strokeRoundedRect(-s, -s * 0.8, s * 2, s * 1.8, s * 0.2);
      g.fillRect(-s, -s * 0.8, s * 2, s * 0.5);
      g.fillRect(-s * 0.6, -s * 1.15, w, s * 0.5);
      g.fillRect(s * 0.6 - w, -s * 1.15, w, s * 0.5);
      break;
    case 'hint': // light bulb
      g.strokeCircle(0, -s * 0.25, s * 0.75);
      g.fillRect(-s * 0.4, s * 0.6, s * 0.8, w);
      g.fillRect(-s * 0.3, s * 0.95, s * 0.6, w);
      break;
    case 'help': // question mark
      g.beginPath();
      g.arc(0, -s * 0.45, s * 0.6, deg(200), deg(60), false);
      g.strokePath();
      g.lineBetween(s * 0.3, -s * 0.0, 0, s * 0.35);
      g.fillCircle(0, s * 0.95, w * 0.8);
      break;
    case 'sound':
    case 'sfx':
    case 'mute': // speaker: two waves (all), one wave (sound effects only), or a cross
      g.fillRect(-s, -s * 0.4, s * 0.6, s * 0.8);
      g.fillTriangle(-s * 0.5, -s * 0.4, s * 0.2, -s, s * 0.2, s);
      g.fillTriangle(-s * 0.5, s * 0.4, s * 0.2, -s, s * 0.2, s);
      if (id !== 'mute') {
        g.beginPath();
        g.arc(s * 0.3, 0, s * 0.55, deg(-50), deg(50), false);
        g.strokePath();
      }
      if (id === 'sound') {
        g.beginPath();
        g.arc(s * 0.3, 0, s * 1.0, deg(-50), deg(50), false);
        g.strokePath();
      } else if (id === 'mute') {
        g.lineBetween(s * 0.55, -s * 0.45, s * 1.25, s * 0.45);
        g.lineBetween(s * 1.25, -s * 0.45, s * 0.55, s * 0.45);
      }
      break;
    case 'home': // house
      g.fillTriangle(-s * 1.1, -s * 0.1, s * 1.1, -s * 0.1, 0, -s * 1.1);
      g.fillRect(-s * 0.75, -s * 0.15, s * 1.5, s * 1.1);
      break;
    case 'palette': // three dots in a ring
      for (let k = 0; k < 3; k++) {
        const a = deg(-90 + k * 120);
        g.fillCircle(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7, s * 0.42);
      }
      break;
    case 'trail': // fading dots
      for (let k = 0; k < 4; k++) {
        g.fillStyle(color, 1 - k * 0.22).fillCircle(
          s * 0.9 - k * s * 0.6,
          0,
          s * (0.42 - k * 0.07),
        );
      }
      break;
    case 'lock':
      g.fillRoundedRect(-s * 0.8, -s * 0.1, s * 1.6, s * 1.2, s * 0.2);
      g.beginPath();
      g.arc(0, -s * 0.1, s * 0.55, deg(180), deg(360), false);
      g.strokePath();
      break;
  }
}

/** A five-point star centred at (x,y). */
export function drawStar(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  filled: boolean,
): void {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(new Phaser.Math.Vector2(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  if (filled) {
    g.fillStyle(THEME.star, 1).fillPoints(pts, true);
  } else {
    g.lineStyle(Math.max(1.5, r * 0.12), THEME.hudDim, 1).strokePoints(pts, true);
  }
}

/** A round icon button. Returns its container; `onPress` fires on pointerdown. */
export interface ButtonOpts {
  /** Small text under the button. */
  readonly label?: string;
  /** Hover tooltip (mouse only). */
  readonly tip?: string;
  /** Green "main action" style. */
  readonly primary?: boolean;
}

/** A chunky pixel-style key with an icon, optional label and hover tooltip. */
export function iconButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  id: IconId,
  onPress: () => void,
  opts: ButtonOpts = {},
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const bg = scene.add.graphics();
  const r = size * 0.22;
  const face = opts.primary ? 0x2f9e6a : 0x3a4166;
  const draw = (hover: boolean) => {
    bg.clear();
    bg.fillStyle(0x0e0f18, 1).fillRoundedRect(-size / 2 - 3, -size / 2 - 3, size + 6, size + 9, r);
    bg.fillStyle(face, 1).fillRoundedRect(-size / 2, -size / 2, size, size, r);
    bg.fillStyle(0x000000, 0.3).fillRoundedRect(-size / 2, size * 0.3, size, size * 0.2, {
      tl: 0,
      tr: 0,
      bl: r,
      br: r,
    });
    bg.fillStyle(0xffffff, hover ? 0.22 : 0.1).fillRoundedRect(
      -size / 2 + 3,
      -size / 2 + 3,
      size - 6,
      size * 0.16,
      r * 0.6,
    );
  };
  draw(false);
  const icon = scene.add.graphics();
  drawIcon(icon, id, size, 0xf3f1ea);
  icon.y = -size * 0.04;
  c.add([bg, icon]);
  if (opts.label) {
    c.add(
      scene.add
        .text(0, size / 2 + 8, opts.label, {
          fontFamily: FONT,
          fontSize: `${Math.max(11, Math.round(size * 0.24))}px`,
          color: '#a9b0c0',
        })
        .setOrigin(0.5, 0),
    );
  }
  c.setSize(size, size);
  c.setInteractive({ useHandCursor: true });
  c.on(
    'pointerdown',
    (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      c.setScale(0.92);
      unlockAudio();
      sfx.click();
      onPress();
    },
  );
  c.on('pointerup', () => c.setScale(1));
  c.on('pointerover', (p: Phaser.Input.Pointer) => {
    draw(true);
    if (opts.tip && isMouse(p)) {
      const ev = p.event as MouseEvent;
      showTip(opts.tip, ev.clientX, ev.clientY, c);
    }
  });
  c.on('pointermove', (p: Phaser.Input.Pointer) => {
    if (opts.tip && isMouse(p)) {
      const ev = p.event as MouseEvent;
      showTip(opts.tip, ev.clientX, ev.clientY, c);
    }
  });
  c.on('pointerout', () => {
    c.setScale(1);
    draw(false);
    hideTip(c);
  });
  c.once('destroy', () => hideTip(c));
  return c;
}

/** True for a real mouse (tooltips are hover-only; touch never shows them). */
export function isMouse(p: Phaser.Input.Pointer): boolean {
  return (p.event as PointerEvent | undefined)?.pointerType === 'mouse' || p.wasTouch === false;
}
