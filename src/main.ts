import Phaser from 'phaser';
import { analytics } from './analytics';
import { DPR } from './render/dpr';
import { MenuScene } from './scenes/MenuScene';
import { PlayScene } from './scenes/PlayScene';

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
  render: { antialias: true, powerPreference: 'default' },
  input: { activePointers: 1 },
  disableContextMenu: true,
  scene: [MenuScene, PlayScene],
});

window.addEventListener('resize', () => {
  game.scale.resize(Math.round(window.innerWidth * DPR), Math.round(window.innerHeight * DPR));
  game.scale.setZoom(1 / DPR);
});

analytics.track({ name: 'session_start' });
let ended = false;
window.addEventListener('pagehide', () => {
  if (ended) return;
  ended = true;
  analytics.track({ name: 'session_end', seconds: analytics.elapsed() });
  analytics.flush();
});

if (import.meta.env.DEV) {
  (window as unknown as { game: Phaser.Game }).game = game;
}
