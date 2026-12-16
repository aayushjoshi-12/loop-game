import Phaser from 'phaser';
import { registerTextures } from '../render/sprites/textures';

/** Builds every sprite texture once, then shows the title screen. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    registerTextures(this);
    this.scene.start('title');
  }
}
