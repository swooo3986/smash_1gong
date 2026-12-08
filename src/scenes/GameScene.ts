import Phaser from 'phaser';
import type { Tile } from '../rules/destruction';
import { FLOORS, FLOOR_W, FLOOR_H, findTile, isWalkable } from '../rules/floors';
import { makeRng } from '../rules/rng';
import { newRun, tick, stage, TIME_LIMIT, MAX_CATCHES, type RunState } from '../rules/run';
import { FONT, TILE, TILE_ORDER, TILE_COLOR, tileIndex } from './style';

const PLAYER_SPEED = 160;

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

  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private hud!: Phaser.GameObjects.Text;
  /** True while standing on the stair tile we arrived on, so it doesn't fire again. */
  private stairLock = false;
  private labels: Phaser.GameObjects.Text[] = [];

  constructor() {
    super('game');
  }

  create() {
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

  update(_time: number, delta: number) {
    if (this.run.status === 'ended') return;
    this.run = tick(this.run, delta / 1000);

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
