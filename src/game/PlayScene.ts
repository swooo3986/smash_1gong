import Phaser from 'phaser';
import { FLOORS, ROOMS } from '../data/floors';
import { hit, isBroken, level, newDestruction } from '../rules/destruction';
import { reconcileGuards, updateGuard, VISION, type Guard } from '../rules/guard';
import { cellCenter, lineOfSight, TILE, toCell, type Breakable, type BreakableKind, type Cell, type Vec } from '../rules/map';
import { clampDt, moveCircle, PLAYER_RADIUS, PLAYER_SPEED, stepStairs, type Traveler } from '../rules/move';
import { capture, escape, isCaught, newRun, score, tick } from '../rules/run';
import { aimBook, BAT, batTargets, BOOK, type Tool } from '../rules/weapons';
import { showChoreScreen } from './choreScreen';
import { createEffects } from './effects';
import { showEndScreen } from './endScreen';
import { createHud } from './hud';
import { createKeyboard, type Controls } from './input';
import { createTouch } from './touch';

const ICONS: Record<BreakableKind, string> = { desk: '🪑', glass: '🪟', cabinet: '🗄️' };
const DEBRIS_COLORS: Record<BreakableKind, number> = { desk: 0xa0522d, glass: 0xa5d8ff, cabinet: 0x9775fa };

interface Book { pos: Vec; dir: Vec; travelled: number; view: Phaser.GameObjects.Text }
interface Attack { at: Vec; noiseRadius: number }
interface GuardView { cone: Phaser.GameObjects.Graphics; body: Phaser.GameObjects.Text; mark: Phaser.GameObjects.Text }

export class PlayScene extends Phaser.Scene {
  private run = newRun();
  /** 잡일 화면이 떠 있는 동안에는 시간만 흐른다 */
  private doingChore = false;
  /** 잡일을 끝낸 마지막 누름이 공격이 되지 않게, 손을 뗄 때까지 공격을 막는다 */
  private attackLocked = false;
  private brokenThisFrame = 0;
  private traveler!: Traveler;
  private facing: Vec = { x: 1, y: 0 };
  private destruction = newDestruction();
  private tool: Tool = 'bat';
  private cooldownMs = 0;
  private books: Book[] = [];
  private objectViews = new Map<string, Phaser.GameObjects.Text>();
  /** 현재 층에서 아직 안 부서진 것들. 길찾기가 칸마다 묻기 때문에 칸 번호로 찾는다 */
  private occupied = new Map<number, Breakable>();
  private guards: Guard[] = [];
  private guardViews: GuardView[] = [];
  private readKeys!: () => Controls;
  private touch!: ReturnType<typeof createTouch>;
  private showFps = new URLSearchParams(location.search).has('fps');
  private effects!: ReturnType<typeof createEffects>;
  private hud!: ReturnType<typeof createHud>;
  private floorLayer?: Phaser.GameObjects.Container;
  private player!: Phaser.GameObjects.Container;
  private nose!: Phaser.GameObjects.Arc;

  constructor() {
    super('play');
  }

  create() {
    this.traveler = this.clubRoom();
    this.readKeys = createKeyboard(this);
    this.touch = createTouch();
    this.effects = createEffects(this);
    this.hud = createHud();
    this.nose = this.add.circle(PLAYER_RADIUS, 0, 4, 0xffffff);
    this.player = this.add.container(0, 0, [this.add.circle(0, 0, PLAYER_RADIUS, 0xf76707), this.nose]).setDepth(10);
    this.cameras.main.setZoom(1.5).startFollow(this.player, true);
    this.enterFloor();
    this.pauseWhilePortrait();
  }

  private pauseWhilePortrait() {
    const portrait = window.matchMedia('(pointer: coarse) and (orientation: portrait)');
    const apply = () => {
      if (this.run.outcome !== 'playing') return;
      this.touch.reset();
      if (portrait.matches) this.scene.pause();
      else this.scene.resume();
    };
    portrait.addEventListener('change', apply);
    apply();
  }

  private readControls(): Controls {
    const keys = this.readKeys();
    const touch = this.touch.read();
    return {
      move: touch.move.x || touch.move.y ? touch.move : keys.move,
      attack: keys.attack || touch.attack,
      swap: keys.swap || touch.swap,
    };
  }

  update(_time: number, delta: number) {
    const dt = clampDt(delta);
    const controls = this.readControls();
    this.run = tick(this.run, dt);
    if (this.doingChore) return;
    if (!controls.attack) this.attackLocked = false;
    else if (this.attackLocked) controls.attack = false;
    this.brokenThisFrame = 0;
    this.walk(controls.move, dt);
    const attack = this.attack(controls, dt);
    this.updateGuards(attack, dt);
    if (this.guards.some((g) => g.mode === 'chase')) this.run.spotted = true;
    else this.run.quietBreaks += this.brokenThisFrame;
    this.checkCaught();
    this.checkExit();
    this.syncPlayer();
    this.updateHud();
  }

  private clubRoom(): Traveler {
    return { floor: 7, pos: cellCenter(FLOORS[7].playerSpawn!), stairsHeld: null };
  }

  private updateHud() {
    this.hud.update({
      floor: this.traveler.floor,
      level: level(this.destruction.points),
      tool: this.tool,
      captures: this.run.captures,
      fps: this.showFps ? Math.round(this.game.loop.actualFps) : undefined,
    });
  }

  private checkCaught() {
    if (!isCaught(this.guards, this.traveler.pos)) return;
    const before = this.run.captures;
    this.run = capture(this.run);
    if (this.run.captures === before) return;
    if (this.run.outcome === 'grad') return this.finish('grad');
    this.doingChore = true;
    showChoreScreen(this.run.captures, () => {
      this.doingChore = false;
      this.attackLocked = true;
      this.traveler = this.clubRoom();
      this.enterFloor();
    });
  }

  private checkExit() {
    if (this.run.outcome !== 'playing' || this.doingChore) return;
    const here = toCell(this.traveler.pos);
    if (!FLOORS[this.traveler.floor].exit.some((e) => e.cx === here.cx && e.cy === here.cy)) return;
    this.run = escape(this.run);
    this.finish('escaped');
  }

  private finish(outcome: 'escaped' | 'grad') {
    this.updateHud();
    this.scene.pause();
    showEndScreen(outcome, score(this.run, this.destruction.points), level(this.destruction.points));
  }

  private walk(move: Vec, dt: number) {
    if (move.x || move.y) {
      const len = Math.hypot(move.x, move.y);
      this.facing = { x: move.x / len, y: move.y / len };
    }
    const step = (PLAYER_SPEED * dt) / 1000;
    const pos = moveCircle(this.traveler.pos, { x: move.x * step, y: move.y * step }, PLAYER_RADIUS, (c) => this.isSolid(c));
    const next = stepStairs({ ...this.traveler, pos }, FLOORS, move);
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
    this.brokenThisFrame += broken.length;
    for (const t of targets) this.effects.hit(cellCenter(t.cell));
    for (const b of broken) {
      this.occupied.delete(this.cellIndex(b.cell));
      this.objectViews.get(b.id)?.destroy();
      this.objectViews.delete(b.id);
      this.effects.smash(cellCenter(b.cell), DEBRIS_COLORS[b.kind]);
    }
    if (gained) this.effects.float(cellCenter(broken[0].cell), `+${gained}`);
  }

  private updateGuards(attack: Attack | null, dt: number) {
    const map = FLOORS[this.traveler.floor];
    const here = toCell(this.traveler.pos);
    const lvl = level(this.destruction.points);
    this.guards = reconcileGuards(this.guards, map, lvl, this.traveler.pos).map((g) =>
      updateGuard(g, {
        map,
        level: lvl,
        player: this.traveler.pos,
        playerInClub: map.club[here.cy][here.cx],
        attack,
        blocked: (c) => this.isSolid(c) || (map.club[c.cy]?.[c.cx] ?? false),
        opaque: (c) => this.isWall(c),
        random: Math.random,
      }, dt),
    );
    this.drawGuards();
  }

  private drawGuards() {
    this.guards.forEach((g, i) => {
      const view = (this.guardViews[i] ??= {
        cone: this.add.graphics().setDepth(8),
        body: this.add.text(0, 0, '👮', { fontSize: '22px', padding: { top: 4 } }).setOrigin(0.5).setDepth(9),
        mark: this.add
          .text(0, 0, '', { fontSize: '22px', fontStyle: 'bold', color: '#ffd43b', stroke: '#000000', strokeThickness: 5 })
          .setOrigin(0.5)
          .setDepth(13),
      });
      const angle = Math.atan2(g.facing.y, g.facing.x);
      view.cone
        .clear()
        .fillStyle(g.mode === 'chase' ? 0xff3b30 : 0xffe066, 0.22)
        .slice(g.pos.x, g.pos.y, VISION.range, angle - VISION.halfAngle, angle + VISION.halfAngle)
        .fillPath();
      view.body.setPosition(g.pos.x, g.pos.y);
      view.mark.setPosition(g.pos.x, g.pos.y - 24).setText(g.mode === 'chase' ? '!' : g.mode === 'investigate' ? '?' : '');
    });
  }

  private clearGuards() {
    for (const v of this.guardViews) {
      v.cone.destroy();
      v.body.destroy();
      v.mark.destroy();
    }
    this.guardViews = [];
    this.guards = [];
  }

  private standing(): Breakable[] {
    return [...this.occupied.values()];
  }

  private cellIndex(c: Cell): number {
    return c.cy * FLOORS[this.traveler.floor].width + c.cx;
  }

  private objectAt(c: Cell): Breakable | undefined {
    return this.occupied.get(this.cellIndex(c));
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
    this.clearGuards();
    this.occupied = new Map(map.breakables.filter((b) => !isBroken(this.destruction, b)).map((b) => [this.cellIndex(b.cell), b]));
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
    for (const r of ROOMS[map.id]) label(cellCenter(r.cell), r.name);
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
