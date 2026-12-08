import Phaser from 'phaser';
import type { GameScene } from './GameScene';

const STICK_R = 60;

/** On-screen joystick (bottom-left) and attack button (bottom-right) for phones. */
export class TouchControls {
  private stickId: number | null = null;

  constructor(scene: GameScene) {
    const { width: w, height: h } = scene.scale;
    const base = { x: 130, y: h - 130 };
    scene.input.addPointer(1); // two fingers: move + attack
    scene.add.circle(base.x, base.y, STICK_R, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.4).setDepth(200);
    const thumb = scene.add.circle(base.x, base.y, 26, 0xffffff, 0.4).setDepth(201);
    const attack = scene.add.circle(w - 120, h - 120, 52, 0xe8590c, 0.55).setDepth(200).setInteractive();
    scene.add.text(w - 120, h - 120, '배트', { fontSize: '22px', color: '#ffffff' }).setOrigin(0.5).setDepth(201);
    attack.on('pointerdown', () => scene.swingBat());

    const moveStick = (p: Phaser.Input.Pointer) => {
      const v = new Phaser.Math.Vector2(p.x - base.x, p.y - base.y).limit(STICK_R);
      thumb.setPosition(base.x + v.x, base.y + v.y);
      scene.touchVec = { x: v.x / STICK_R, y: v.y / STICK_R };
    };
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.stickId === null && p.x < w / 2) { this.stickId = p.id; moveStick(p); }
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.id === this.stickId) moveStick(p); });
    const release = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.stickId) return;
      this.stickId = null;
      thumb.setPosition(base.x, base.y);
      scene.touchVec = { x: 0, y: 0 };
    };
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
  }
}
