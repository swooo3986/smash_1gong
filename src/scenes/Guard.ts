import Phaser from 'phaser';
import { nextStep, canSee, type P } from '../rules/grid';
import { isSafe } from '../rules/floors';
import { FONT, TILE } from './style';
import type { GameScene } from './GameScene';

const PATROL_SPEED = 90;
const CHASE_SPEED = 150;
const LOOK_EVERY = 300; // ms
const GIVE_UP_AFTER = 3000; // ms without seeing the player
const CATCH_DIST = TILE * 0.6;

type Mode = 'patrol' | 'chase' | 'return';

/** Can't be hurt by anything; patrols, chases what it sees, never enters 과방. */
export class Guard {
  paused = false;
  mode: Mode = 'patrol';
  readonly sprite: Phaser.GameObjects.Image;
  private cone: Phaser.GameObjects.Graphics;
  private alert: Phaser.GameObjects.Text;
  private facing = 0;
  private waypoint = 1;
  private dir = 1;
  private target: P;
  private lastLook = 0;
  private lastSeen = -Infinity;

  constructor(private scene: GameScene, private path: [number, number][]) {
    const [x, y] = path[0];
    this.sprite = scene.add.image(x * TILE + TILE / 2, y * TILE + TILE / 2, 'guard').setDepth(10);
    this.cone = scene.add.graphics().setDepth(8);
    this.alert = scene.add.text(0, 0, '!', { fontFamily: FONT, fontSize: '26px', color: '#ff4d4f', fontStyle: 'bold' })
      .setOrigin(0.5, 1).setDepth(12).setVisible(false);
    this.target = [x, y];
  }

  get tile(): P {
    return this.scene.tileAt(this.sprite.x, this.sprite.y);
  }

  update(time: number, dt: number) {
    if (this.paused) return;
    const tiles = this.scene.floors[this.scene.floorIndex];
    const player = this.scene.tileAt(this.scene.player.x, this.scene.player.y);
    const onSafe = isSafe(tiles[player[1]][player[0]]);

    if (time - this.lastLook >= LOOK_EVERY) {
      this.lastLook = time;
      if (this.scene.run.status === 'free' && !onSafe && canSee(tiles, this.tile, this.facing, player)) {
        this.lastSeen = time;
        this.mode = 'chase';
      } else if (this.mode === 'chase' && (onSafe || time - this.lastSeen > GIVE_UP_AFTER)) {
        this.mode = 'return';
      }
    }

    // Walk toward the centre of the current target tile; pick the next one on arrival.
    const tx = this.target[0] * TILE + TILE / 2, ty = this.target[1] * TILE + TILE / 2;
    const speed = this.mode === 'chase' ? CHASE_SPEED : PATROL_SPEED;
    const dist = Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, tx, ty);
    const step = speed * dt / 1000;
    if (dist > step) {
      this.facing = Math.atan2(ty - this.sprite.y, tx - this.sprite.x);
      this.sprite.x += Math.cos(this.facing) * step;
      this.sprite.y += Math.sin(this.facing) * step;
    } else {
      this.sprite.setPosition(tx, ty);
      this.target = this.nextTarget(tiles, player) ?? this.target;
    }
    this.sprite.setRotation(this.facing);

    if (this.scene.run.status === 'free' && !onSafe &&
        Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, this.scene.player.x, this.scene.player.y) < CATCH_DIST) {
      this.scene.caught();
    }
    this.draw();
  }

  private nextTarget(tiles: GameScene['floors'][number], player: P): P | null {
    if (this.mode === 'chase') return nextStep(tiles, this.tile, player);
    const wp = this.path[this.waypoint];
    if (this.tile[0] === wp[0] && this.tile[1] === wp[1]) {
      this.mode = 'patrol';
      if (this.waypoint + this.dir < 0 || this.waypoint + this.dir >= this.path.length) this.dir = -this.dir;
      this.waypoint += this.dir;
    }
    return nextStep(tiles, this.tile, this.path[this.waypoint]);
  }

  private draw() {
    const chasing = this.mode === 'chase';
    this.cone.clear().fillStyle(chasing ? 0xff4d4f : 0xfff3bf, chasing ? 0.22 : 0.14)
      .slice(this.sprite.x, this.sprite.y, TILE * 6, this.facing - Math.PI / 4, this.facing + Math.PI / 4).fillPath();
    this.alert.setVisible(chasing).setPosition(this.sprite.x, this.sprite.y - 14);
  }

  destroy() {
    this.sprite.destroy();
    this.cone.destroy();
    this.alert.destroy();
  }
}
