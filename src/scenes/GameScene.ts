import Phaser from 'phaser';
import type { Tile } from '../rules/destruction';
import { FLOORS, FLOOR_W, FLOOR_H, findTile, isWalkable } from '../rules/floors';
import { isBreakable } from '../rules/destruction';
import { makeRng } from '../rules/rng';
import { newRun, tick, stage, onBreak, onCaught, onChoreDone, onEscape, TIME_LIMIT, MAX_CATCHES, type RunState } from '../rules/run';
import { FONT, TILE, TILE_ORDER, TILE_COLOR, tileIndex } from './style';
import { Guard } from './Guard';
import { TouchControls } from './TouchControls';

const PLAYER_SPEED = 160;
const SWING_COOLDOWN = 350;

export class GameScene extends Phaser.Scene {
  run!: RunState;
  floorIndex = 6;
  player!: Phaser.Physics.Arcade.Sprite;
  layer!: Phaser.Tilemaps.TilemapLayer;
  /** Mutable copy of every floor, so broken tiles stay broken. */
  floors!: Tile[][][];
  /** Last movement direction in radians (0 = right). */
  facing = 0;
  moveInput = { x: 0, y: 0 };
  /** Set by TouchControls; used when no key is held. */
  touchVec = { x: 0, y: 0 };
  guards: Guard[] = [];

  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private hud!: Phaser.GameObjects.Text;
  /** True while standing on the stair tile we arrived on, so it doesn't fire again. */
  private stairLock = false;
  private labels: Phaser.GameObjects.Text[] = [];
  private lastSwing = -Infinity;

  constructor() {
    super('game');
  }

  create() {
    // The scene object is reused on "다시 하기", so reset everything a previous run left behind.
    this.guards = [];
    this.labels = [];
    this.layer = undefined as unknown as Phaser.Tilemaps.TilemapLayer;
    this.lastSwing = -Infinity;
    this.touchVec = { x: 0, y: 0 };
    this.run = newRun(makeRng(Date.now()));
    this.floors = FLOORS.map(f => f.tiles.map(r => [...r]));
    this.makeTextures();
    this.keys = this.input.keyboard!.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
    }) as typeof this.keys;

    this.player = this.physics.add.sprite(0, 0, 'player').setDepth(10);
    this.player.setCircle(11, 5, 5);
    this.hud = this.add.text(12, 6, '', { fontFamily: FONT, fontSize: '18px', color: '#ffffff' })
      .setDepth(100).setScrollFactor(0);
    this.loadFloor(6, findTile(FLOORS[6], 'S')!);

    this.input.keyboard!.on('keydown-SPACE', () => this.swingBat());
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!p.wasTouch) this.swingBat(); });
    if (this.sys.game.device.input.touch) new TouchControls(this);
  }

  /** Hit the tile in front of the player and the two beside it (±45°). */
  swingBat() {
    if (this.run.status !== 'free' || this.time.now - this.lastSwing < SWING_COOLDOWN) return;
    this.lastSwing = this.time.now;
    const arc = this.add.graphics().setDepth(11).lineStyle(4, 0xffffff, 0.8);
    arc.beginPath().arc(this.player.x, this.player.y, 30, this.facing - 0.9, this.facing + 0.9).strokePath();
    this.tweens.add({ targets: arc, alpha: 0, duration: 150, onComplete: () => arc.destroy() });

    const hit = new Set<string>();
    for (const da of [0, -Math.PI / 4, Math.PI / 4]) {
      const [tx, ty] = this.tileAt(this.player.x + Math.cos(this.facing + da) * 30, this.player.y + Math.sin(this.facing + da) * 30);
      if (!hit.has(`${tx},${ty}`)) { hit.add(`${tx},${ty}`); this.breakTile(tx, ty); }
    }
  }

  private breakTile(x: number, y: number) {
    const tile = this.floors[this.floorIndex][y][x];
    if (!isBreakable(tile)) return;
    this.floors[this.floorIndex][y][x] = '.';
    this.layer.putTileAt(tileIndex('.'), x, y);
    this.run = onBreak(this.run, tile);

    const cx = x * TILE + TILE / 2, cy = y * TILE + TILE / 2;
    const flash = this.add.rectangle(cx, cy, TILE, TILE, 0xffffff).setDepth(9);
    this.tweens.add({ targets: flash, alpha: 0, duration: 120, onComplete: () => flash.destroy() });
    const bits = this.add.particles(cx, cy, 'spark', {
      speed: { min: 80, max: 220 }, lifespan: 400, scale: { start: 1, end: 0 }, tint: TILE_COLOR[tile], emitting: false,
    }).setDepth(9);
    bits.explode(Phaser.Math.Between(6, 10));
    this.time.delayedCall(500, () => bits.destroy());
    this.cameras.main.shake(80, 0.004);
  }

  private makeTextures() {
    if (this.textures.exists('tiles')) return;
    const g = this.add.graphics();
    TILE_ORDER.forEach((t, i) => {
      g.fillStyle(TILE_COLOR[t]).fillRect(i * TILE, 0, TILE, TILE);
      if (t === 'g') g.lineStyle(2, 0xffffff, 0.6).lineBetween(i * TILE + 6, 26, i * TILE + 26, 6);
      if (t === 'U' || t === 'D') g.fillStyle(0x000000, 0.25).fillRect(i * TILE, t === 'U' ? 0 : 16, TILE, 16);
    });
    g.generateTexture('tiles', TILE * TILE_ORDER.length, TILE);
    g.clear().fillStyle(0xe8590c).fillCircle(16, 16, 12).fillStyle(0xffffff).fillCircle(22, 16, 4);
    g.generateTexture('player', 32, 32);
    g.clear().fillStyle(0x364fc7).fillCircle(16, 16, 12).fillStyle(0x15206b).fillRect(18, 8, 8, 16);
    g.generateTexture('guard', 32, 32);
    g.clear().fillStyle(0xffffff).fillRect(0, 0, 6, 6);
    g.generateTexture('spark', 6, 6);
    g.destroy();
  }

  /** Redraw the map for floor `index` (0 = 1F) and put the player on tile `spawn`. */
  loadFloor(index: number, spawn: [number, number]) {
    this.floorIndex = index;
    this.layer?.tilemap.destroy();
    const map = this.make.tilemap({ data: this.floors[index].map(r => r.map(tileIndex)), tileWidth: TILE, tileHeight: TILE });
    this.layer = map.createLayer(0, map.addTilesetImage('tiles')!, 0, 0)!;
    this.layer.setCollision(TILE_ORDER.filter(t => !isWalkable(t)).map(tileIndex));
    this.physics.world.colliders.getActive().forEach(c => c.destroy());
    this.physics.add.collider(this.player, this.layer);
    this.player.setPosition(spawn[0] * TILE + TILE / 2, spawn[1] * TILE + TILE / 2);
    this.stairLock = true;
    this.drawLabels();
    this.guards.forEach(g => g.destroy());
    const path = FLOORS[index].guardPath;
    this.guards = path.length ? [new Guard(this, path)] : [];
  }

  private drawLabels() {
    this.labels.forEach(l => l.destroy());
    const label = (t: Tile, text: string, size = 16) => {
      const p = findTile({ level: 0, tiles: this.floors[this.floorIndex], guardPath: [] }, t);
      if (p) this.labels.push(this.add.text(p[0] * TILE + TILE / 2, p[1] * TILE + TILE / 2, text,
        { fontFamily: FONT, fontSize: `${size}px`, color: '#000000', fontStyle: 'bold' }).setOrigin(0.5).setDepth(5));
    };
    label('U', '▲'); label('D', '▼'); label('E', '출구', 11); label('R', '과방', 22);
  }

  tileAt(x: number, y: number): [number, number] {
    return [Phaser.Math.Clamp(Math.floor(x / TILE), 0, FLOOR_W - 1), Phaser.Math.Clamp(Math.floor(y / TILE), 0, FLOOR_H - 1)];
  }

  /** A guard reached the player. */
  caught() {
    this.run = onCaught(this.run);
    this.guards.forEach(g => (g.paused = true));
    if (this.run.status === 'ended') this.endRun();
    else this.startChore();
  }

  startChore() {
    this.scene.launch('chore');
  }

  /** Called by ChoreScene: back to free, respawn in 과방. */
  finishChore() {
    this.run = onChoreDone(this.run);
    this.loadFloor(6, findTile(FLOORS[6], 'R')!);
  }

  endRun() {
    this.scene.stop('chore');
    this.scene.start('ending', { ending: this.run.ending, grades: this.run.grades });
  }

  update(time: number, delta: number) {
    if (this.run.status === 'ended') return;
    // Escape before the timer, so reaching the exit on the last frame still counts.
    const [px, py] = this.tileAt(this.player.x, this.player.y);
    if (this.floors[this.floorIndex][py][px] === 'E') {
      this.run = onEscape(this.run);
      if (this.run.status === 'ended') { this.endRun(); return; }
    }
    this.run = tick(this.run, delta / 1000);
    if (this.run.status === 'ended') { this.endRun(); return; }
    this.guards.forEach(g => g.update(time, delta));

    const k = this.keys;
    const kx = (+(k.right.isDown || k.d.isDown)) - (+(k.left.isDown || k.a.isDown));
    const ky = (+(k.down.isDown || k.s.isDown)) - (+(k.up.isDown || k.w.isDown));
    this.moveInput = kx || ky ? { x: kx, y: ky } : this.touchVec;
    const v = new Phaser.Math.Vector2(this.moveInput.x, this.moveInput.y);
    if (v.lengthSq() > 1) v.normalize();
    if (this.run.status === 'free') {
      this.player.setVelocity(v.x * PLAYER_SPEED, v.y * PLAYER_SPEED);
      if (v.lengthSq() > 0.01) { this.facing = v.angle(); this.player.setRotation(this.facing); }
    } else {
      this.player.setVelocity(0, 0);
    }

    this.checkStairs();
    this.drawHud();
  }

  private checkStairs() {
    const [tx, ty] = this.tileAt(this.player.x, this.player.y);
    const t = this.floors[this.floorIndex][ty][tx];
    if (t !== 'U' && t !== 'D') { this.stairLock = false; return; }
    if (this.stairLock) return;
    const to = this.floorIndex + (t === 'U' ? 1 : -1);
    this.loadFloor(to, findTile(FLOORS[to], t === 'U' ? 'D' : 'U')!);
  }

  private drawHud() {
    const st = stage(this.run);
    const left = Math.max(0, Math.ceil(TIME_LIMIT - this.run.elapsed));
    const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    this.hud.setText(
      `${this.floorIndex + 1}F    파괴 ${'■'.repeat(st)}${'□'.repeat(10 - st)} ${st}/10    잡힘 ${this.run.caught}/${MAX_CATCHES}    ${mmss}`);
  }
}
