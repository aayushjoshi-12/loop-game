import Phaser from 'phaser';
import './ui/ui.css';
import { analytics, configureAnalytics } from './analytics';
import { isChildSafe } from './core';
import { loadProfile, saveProfile } from './platform/storage';
import { setPalette } from './render/palettes';
import { askBirthYear } from './scenes/AgeGate';
import { DPR } from './render/dpr';
import { clearHash, readLinkFromHash } from './platform/links';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { TitleScene } from './scenes/TitleScene';
import { applyAudio } from './render/audioSettings';
import { music } from './render/music';
import { audio, unlockAudio } from './render/sfx';
import { PlayScene } from './scenes/PlayScene';

// Canvas text needs the pixel font loaded first (bundled; falls back after 1.5 s).
await Promise.race([
  document.fonts
    .load('700 20px "Pixelify Sans"', 'Ab0')
    .then(() => document.fonts.load('400 20px "Pixelify Sans"', 'Ab0')),
  new Promise((r) => setTimeout(r, 1500)),
]).catch(() => undefined);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14161c',
  // Render at device pixels (capped by DPR) and zoom the canvas back down to CSS size.
  scale: {
    mode: Phaser.Scale.NONE,
    width: Math.round(window.innerWidth * DPR),
    height: Math.round(window.innerHeight * DPR),
    zoom: 1 / DPR,
  },
  render: { antialias: true, roundPixels: true, powerPreference: 'default' },
  input: { activePointers: 1 },
  disableContextMenu: true,
  scene: [BootScene, TitleScene, MenuScene, PlayScene],
});

// Friend links (#play=...): the menu scene picks this up on boot and opens the room.
const link = readLinkFromHash();
if (link) {
  game.registry.set('pendingLink', link);
  clearHash();
}
window.addEventListener('hashchange', () => {
  const next = readLinkFromHash();
  if (!next) return;
  clearHash();
  game.scene.getScenes(true).forEach((s) => s.scene.stop());
  game.scene.start('play', { friend: next });
});

window.addEventListener('resize', () => {
  game.scale.resize(Math.round(window.innerWidth * DPR), Math.round(window.innerHeight * DPR));
  game.scale.setZoom(1 / DPR);
});

analytics.track({ name: 'session_start' });

// First launch: the neutral age question decides child-safe mode before any event leaves.
const profile = loadProfile();
setPalette(profile.palette);
applyAudio(profile.sound, profile.music);
music.start();
// Browsers only allow audio after a user gesture: the first click, tap or key starts it.
for (const type of ['pointerdown', 'keydown'] as const)
  window.addEventListener(type, () => unlockAudio(), { capture: true, passive: true });
const year = new Date().getUTCFullYear();
if (profile.birthYear === undefined) {
  void askBirthYear(year).then((birthYear) => {
    saveProfile({ ...profile, birthYear });
    configureAnalytics({ childSafe: isChildSafe(birthYear, year) });
  });
} else {
  configureAnalytics({ childSafe: isChildSafe(profile.birthYear, year) });
}
let ended = false;
window.addEventListener('pagehide', () => {
  if (ended) return;
  ended = true;
  analytics.track({ name: 'session_end', seconds: analytics.elapsed() });
  analytics.flush();
});

if (import.meta.env.DEV) {
  (window as unknown as { game: Phaser.Game }).game = game;
  (window as unknown as { audio: typeof audio }).audio = audio;
}
