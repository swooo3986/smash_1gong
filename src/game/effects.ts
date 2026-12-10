import Phaser from 'phaser';
import type { Vec } from '../rules/map';
import { BAT } from '../rules/weapons';

const MAX_DEBRIS = 60;
const DEBRIS_PER_BREAK = 8;

export function createEffects(scene: Phaser.Scene) {
  let debris = 0;
  return {
    swing(pos: Vec, facing: Vec) {
      const angle = Math.atan2(facing.y, facing.x);
      const arc = scene.add.graphics().setDepth(11);
      arc.fillStyle(0xffffff, 0.45).slice(pos.x, pos.y, BAT.range, angle - BAT.halfAngle, angle + BAT.halfAngle).fillPath();
      scene.tweens.add({ targets: arc, alpha: 0, duration: 140, onComplete: () => arc.destroy() });
    },
    hit(at: Vec) {
      scene.cameras.main.shake(80, 0.006);
      const flash = scene.add.rectangle(at.x, at.y, 30, 30, 0xffffff, 0.8).setDepth(12);
      scene.tweens.add({ targets: flash, alpha: 0, duration: 120, onComplete: () => flash.destroy() });
    },
    smash(at: Vec, color: number) {
      scene.cameras.main.shake(150, 0.012, true);
      for (let i = 0; i < DEBRIS_PER_BREAK && debris < MAX_DEBRIS; i++) {
        debris++;
        const piece = scene.add.rectangle(at.x, at.y, Phaser.Math.Between(4, 9), Phaser.Math.Between(4, 9), color).setDepth(12);
        scene.tweens.add({
          targets: piece,
          x: at.x + Phaser.Math.Between(-48, 48),
          y: at.y + Phaser.Math.Between(-48, 48),
          angle: Phaser.Math.Between(-360, 360),
          alpha: 0,
          duration: Phaser.Math.Between(350, 600),
          ease: 'Cubic.easeOut',
          onComplete: () => {
            debris--;
            piece.destroy();
          },
        });
      }
    },
    float(at: Vec, text: string) {
      const label = scene.add
        .text(at.x, at.y - 10, text, { fontSize: '16px', fontStyle: 'bold', color: '#ffd43b', stroke: '#000000', strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(13);
      scene.tweens.add({ targets: label, y: at.y - 46, alpha: 0, duration: 800, onComplete: () => label.destroy() });
    },
  };
}
