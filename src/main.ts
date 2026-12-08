import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';
import { ChoreScene } from './scenes/ChoreScene';
import { EndingScene } from './scenes/EndingScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: 1280,
  height: 704,
  backgroundColor: '#16181D',
  parent: document.body,
  physics: { default: 'arcade' },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [GameScene, ChoreScene, EndingScene],
});

// Dev-only handle for headless checks.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
