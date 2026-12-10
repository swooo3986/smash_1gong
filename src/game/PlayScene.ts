import Phaser from 'phaser';
import { FLOORS } from '../data/floors';
import { hit, isBroken, level, newDestruction } from '../rules/destruction';
import { cellCenter, lineOfSight, TILE, toCell, type Breakable, type BreakableKind, type Cell, type Vec } from '../rules/map';
import { clampDt, moveCircle, PLAYER_RADIUS, PLAYER_SPEED, stepStairs, type Traveler } from '../rules/move';
import { aimBook, BAT, batTargets, BOOK, type Tool } from '../rules/weapons';
import { createEffects } from './effects';
import { createHud } from './hud';
import { createKeyboard, type Controls } from './input';

const ICONS: Record<BreakableKind, string> = { desk: '🪑', glass: '🪟', cabinet: '🗄️' };
const DEBRIS_COLORS: Record<BreakableKind, number> = { desk: 0xa0522d, glass: 0xa5d8ff, cabinet: 0x9775fa };

interface Book { pos: Vec; dir: Vec; travelled: number; view: Phaser.GameObjects.Text }
interface Attack { at: Vec; noiseRadius: number }

export class PlayScene extends Phaser.Scene {
  private traveler!: Traveler;
  private facing: Vec = { x: 1, y: 0 };
  private destruction = newDestruction();
  private tool: Tool = 'bat';
  private cooldownMs = 0;
  private books: Book[] = [];
  private objectViews = new Map<string, Phaser.GameObjects.Text>();
  private readControls!: () => Controls;
  private effects!: ReturnType<typeof createEffects>;
  private hud!: ReturnType<typeof createHud>;
  private floorLayer?: Phaser.GameObjects.Container;
  private player!: Phaser.GameObjects.Container;
  private nose!: Phaser.GameObjects.Arc;

  constructor() {
    super('play');
  }

  create() {
    this.traveler = { floor: 7, pos: cellCenter(FLOORS[7].playerSpawn!), stairsCooldownMs: 0 };
    this.readControls = createKeyboard(this);
    this.effects = createEffects(this);
    this.hud = createHud();
    this.nose = this.add.circle(PLAYER_RADIUS, 0, 4, 0xffffff);
    this.player = this.add.container(0, 0, [this.add.circle(0, 0, PLAYER_RADIUS, 0xf76707), this.nose]).setDepth(10);
    this.cameras.main.setZoom(1.5).startFollow(this.player, true);
    this.enterFloor();
  }

  update(_time: number, delta: number) {
    const dt = clampDt(delta);
    const controls = this.readControls();
    this.walk(controls.move, dt);
    this.attack(controls, dt);
    this.syncPlayer();
    this.hud.update({ floor: this.traveler.floor, level: level(this.destruction.points), tool: this.tool });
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

  /** 이번 프레임에 무언가를 맞힌 공격이 있으면 돌려준다 */
  private attack(controls: Controls, dt: number): Attack | null {
    if (controls.swap) this.tool = this.tool === 'bat' ? 'book' : 'bat';
    let attack = this.flyBooks(dt);
    this.cooldownMs -= dt;
    if (!controls.attack || this.cooldownMs > 0) return attack;

    const pos = this.traveler.pos;
    if (this.tool === 'bat') {
      this.cooldownMs = BAT.cooldownMs;
      this.effects.swing(pos, this.facing);
      const targets = batTargets(pos, this.facing, this.standing());
      if (targets.length) {
        this.strike(targets);
        attack = { at: pos, noiseRadius: BAT.noiseRadius };
      }
    } else {
      this.cooldownMs = BOOK.cooldownMs;
      const dir = aimBook(pos, this.facing, this.standing(), (to) => lineOfSight(pos, to, (c) => this.isWall(c)));
      const view = this.add.text(pos.x, pos.y, '📕', { fontSize: '16px', padding: { top: 3 } }).setOrigin(0.5).setDepth(11);
      this.books.push({ pos: { ...pos }, dir, travelled: 0, view });
    }
    return attack;
  }

  private flyBooks(dt: number): Attack | null {
    let attack: Attack | null = null;
    const step = (BOOK.speed * dt) / 1000;
    this.books = this.books.filter((book) => {
      book.pos = { x: book.pos.x + book.dir.x * step, y: book.pos.y + book.dir.y * step };
      book.travelled += step;
      book.view.setPosition(book.pos.x, book.pos.y).setAngle(book.travelled * 4);
      const cell = toCell(book.pos);
      const target = this.objectAt(cell);
      if (target) {
        this.strike([target]);
        attack = { at: this.traveler.pos, noiseRadius: BOOK.noiseRadius };
      }
      if (target || this.isWall(cell) || book.travelled >= BOOK.range) {
        book.view.destroy();
        return false;
      }
      return true;
    });
    return attack;
  }

  private strike(targets: Breakable[]) {
    const { broken, gained } = hit(this.destruction, targets);
    for (const t of targets) this.effects.hit(cellCenter(t.cell));
    for (const b of broken) {
      this.objectViews.get(b.id)?.destroy();
      this.objectViews.delete(b.id);
      this.effects.smash(cellCenter(b.cell), DEBRIS_COLORS[b.kind]);
    }
    if (gained) this.effects.float(cellCenter(broken[0].cell), `+${gained}`);
  }

  /** 현재 층에서 아직 안 부서진 것들 */
  private standing(): Breakable[] {
    return FLOORS[this.traveler.floor].breakables.filter((b) => !isBroken(this.destruction, b));
  }

  private objectAt(c: Cell): Breakable | undefined {
    return this.standing().find((b) => b.cell.cx === c.cx && b.cell.cy === c.cy);
  }

  private isWall(c: Cell): boolean {
    return FLOORS[this.traveler.floor].walls[c.cy]?.[c.cx] ?? true;
  }

  private isSolid(c: Cell): boolean {
    return this.isWall(c) || this.objectAt(c) !== undefined;
  }

  private syncPlayer() {
    this.player.setPosition(this.traveler.pos.x, this.traveler.pos.y);
    this.nose.setPosition(this.facing.x * PLAYER_RADIUS, this.facing.y * PLAYER_RADIUS);
  }

  private enterFloor() {
    const map = FLOORS[this.traveler.floor];
    this.floorLayer?.destroy(true);
    this.books.forEach((b) => b.view.destroy());
    this.books = [];
    this.objectViews.clear();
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

    for (const b of this.standing()) {
      const at = cellCenter(b.cell);
      const view = this.add.text(at.x, at.y, ICONS[b.kind], { fontSize: '22px', padding: { top: 4 } }).setOrigin(0.5);
      this.objectViews.set(b.id, view);
      this.floorLayer.add(view);
    }

    this.cameras.main.setBounds(0, 0, map.width * TILE, map.height * TILE);
    this.syncPlayer();
  }
}
