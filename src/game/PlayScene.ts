import Phaser from 'phaser';
import { FLOORS } from '../data/floors';
import { cellCenter, TILE, type BreakableKind, type Cell, type Vec } from '../rules/map';
import { clampDt, moveCircle, PLAYER_RADIUS, PLAYER_SPEED, stepStairs, type Traveler } from '../rules/move';
import { createKeyboard, type Controls } from './input';

const ICONS: Record<BreakableKind, string> = { desk: '🪑', glass: '🪟', cabinet: '🗄️' };

export class PlayScene extends Phaser.Scene {
  private traveler!: Traveler;
  private facing: Vec = { x: 1, y: 0 };
  private readControls!: () => Controls;
  private floorLayer?: Phaser.GameObjects.Container;
  private player!: Phaser.GameObjects.Container;
  private nose!: Phaser.GameObjects.Arc;

  constructor() {
    super('play');
  }

  create() {
    this.traveler = { floor: 7, pos: cellCenter(FLOORS[7].playerSpawn!), stairsCooldownMs: 0 };
    this.readControls = createKeyboard(this);
    this.nose = this.add.circle(PLAYER_RADIUS, 0, 4, 0xffffff);
    this.player = this.add.container(0, 0, [this.add.circle(0, 0, PLAYER_RADIUS, 0xf76707), this.nose]).setDepth(10);
    this.cameras.main.setZoom(1.5).startFollow(this.player, true);
    this.enterFloor();
  }

  update(_time: number, delta: number) {
    const dt = clampDt(delta);
    const controls = this.readControls();
    this.walk(controls.move, dt);
    this.syncPlayer();
  }

  private walk(move: Vec, dt: number) {
    if (move.x || move.y) {
      const len = Math.hypot(move.x, move.y);
      this.facing = { x: move.x / len, y: move.y / len };
    }
    const step = (PLAYER_SPEED * dt) / 1000;
    const pos = moveCircle(this.traveler.pos, { x: move.x * step, y: move.y * step }, PLAYER_RADIUS, (c) => this.isSolid(c));
    const next = stepStairs({ ...this.traveler, pos }, FLOORS, dt);
    const changed = next.floor !== this.traveler.floor;
    this.traveler = next;
    if (changed) this.enterFloor();
  }

  private isWall(c: Cell): boolean {
    return FLOORS[this.traveler.floor].walls[c.cy]?.[c.cx] ?? true;
  }

  private isSolid(c: Cell): boolean {
    return this.isWall(c) || FLOORS[this.traveler.floor].breakables.some((b) => b.cell.cx === c.cx && b.cell.cy === c.cy);
  }

  private syncPlayer() {
    this.player.setPosition(this.traveler.pos.x, this.traveler.pos.y);
    this.nose.setPosition(this.facing.x * PLAYER_RADIUS, this.facing.y * PLAYER_RADIUS);
  }

  private enterFloor() {
    const map = FLOORS[this.traveler.floor];
    this.floorLayer?.destroy(true);
    const tiles = this.add.graphics();
    this.floorLayer = this.add.container(0, 0, [tiles]);

    for (let cy = 0; cy < map.height; cy++) {
      for (let cx = 0; cx < map.width; cx++) {
        const color = map.walls[cy][cx] ? 0x2b303b : map.club[cy][cx] ? 0x35548a : (cx + cy) % 2 ? 0x6b7280 : 0x717886;
        tiles.fillStyle(color).fillRect(cx * TILE, cy * TILE, TILE, TILE);
      }
    }
    for (const s of map.stairs) tiles.fillStyle(0xd9980b).fillRect(s.cx * TILE, s.cy * TILE, TILE, TILE);
    for (const e of map.exit) tiles.fillStyle(0x2f9e44).fillRect(e.cx * TILE, e.cy * TILE, TILE, TILE);

    const label = (at: Vec, text: string) =>
      this.floorLayer!.add(
        this.add.text(at.x, at.y, text, { fontSize: '14px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5),
      );
    if (map.playerSpawn) label(cellCenter({ cx: map.playerSpawn.cx, cy: map.playerSpawn.cy - 2 }), '과방');
    if (map.stairs[0]) label(cellCenter({ cx: map.stairs[0].cx - 1, cy: map.stairs[0].cy - 1 }), '계단');
    if (map.exit[0]) label(cellCenter({ cx: map.exit[0].cx + 1, cy: map.exit[0].cy - 1 }), '출구');

    for (const b of map.breakables) {
      const at = cellCenter(b.cell);
      this.floorLayer.add(this.add.text(at.x, at.y, ICONS[b.kind], { fontSize: '22px', padding: { top: 4 } }).setOrigin(0.5));
    }

    this.cameras.main.setBounds(0, 0, map.width * TILE, map.height * TILE);
    this.syncPlayer();
  }
}
