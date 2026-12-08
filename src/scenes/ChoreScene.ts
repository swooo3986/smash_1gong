import Phaser from 'phaser';
import { FONT } from './style';
import type { GameScene } from './GameScene';

const PAGES = 100;
const PER_TAP = 5;

/** 학부연구생 잡일: copy 100 pages, 5 per press. The run timer keeps going underneath. */
export class ChoreScene extends Phaser.Scene {
  private pages = 0;

  constructor() {
    super('chore');
  }

  create() {
    this.pages = 0;
    const { width: w, height: h } = this.scale;
    this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.7);
    this.add.text(w / 2, h / 2 - 90, '학부연구생이 되었습니다', { fontFamily: FONT, fontSize: '40px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(w / 2, h / 2 - 35, '잡일: 복사 100장! (스페이스 또는 화면 탭)', { fontFamily: FONT, fontSize: '22px', color: '#ced4da' }).setOrigin(0.5);
    const counter = this.add.text(w / 2, h / 2 + 40, '', { fontFamily: FONT, fontSize: '56px', color: '#ffd43b', fontStyle: 'bold' }).setOrigin(0.5);
    const bar = this.add.rectangle(w / 2 - 200, h / 2 + 110, 0, 18, 0xffd43b).setOrigin(0, 0.5);
    this.add.rectangle(w / 2, h / 2 + 110, 400, 18).setStrokeStyle(2, 0xffffff);

    const press = () => {
      this.pages = Math.min(PAGES, this.pages + PER_TAP);
      counter.setText(`${this.pages} / ${PAGES}`);
      bar.width = 400 * this.pages / PAGES;
      if (this.pages >= PAGES) {
        (this.scene.get('game') as GameScene).finishChore();
        this.scene.stop();
      }
    };
    counter.setText(`0 / ${PAGES}`);
    // A Key object fires 'down' once per press, so holding SPACE doesn't do the chore for you.
    this.input.keyboard!.addKey('SPACE').on('down', press);
    this.input.on('pointerdown', press);
  }
}
