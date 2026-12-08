import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  create() {
    this.add.text(640, 352, '제1공학관 부수기', { fontSize: '48px', color: '#ffffff' }).setOrigin(0.5);
  }
}
