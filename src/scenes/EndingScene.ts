import Phaser from 'phaser';
import type { Ending } from '../rules/run';
import type { Grades } from '../rules/grades';
import { SUBJECTS } from '../data/subjects';
import { FONT } from './style';

const TITLE: Record<Ending['kind'], string> = {
  full: '전액 장학금!',
  half: '반액 장학금',
  national: '국가장학금만…',
  none: '학자금 없음. 다음 학기에 뵙겠습니다',
  grad: '대학원 진학 엔딩. 축하합니다… 5년 뒤에 뵙겠습니다.',
};

export const endingTitle = (e: Ending): string => (e.timedOut ? '시간 초과. 학자금 없음' : TITLE[e.kind]);

export class EndingScene extends Phaser.Scene {
  constructor() {
    super('ending');
  }

  create(data: { ending: Ending; grades: Grades }) {
    const { ending, grades } = data;
    const { width: w } = this.scale;
    const title = endingTitle(ending);
    this.add.text(w / 2, 110, title, { fontFamily: FONT, fontSize: '40px', color: ending.kind === 'grad' ? '#ff6b6b' : '#ffd43b', fontStyle: 'bold', align: 'center', wordWrap: { width: w - 120 } }).setOrigin(0.5);

    this.add.text(w / 2, 200, '성적표', { fontFamily: FONT, fontSize: '24px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    SUBJECTS.forEach((s, i) => {
      this.add.text(w / 2 - 140, 245 + i * 38, s.name, { fontFamily: FONT, fontSize: '24px', color: '#ced4da' });
      this.add.text(w / 2 + 140, 245 + i * 38, grades[s.id], { fontFamily: FONT, fontSize: '24px', color: '#ffffff', fontStyle: 'bold' }).setOrigin(1, 0);
    });
    this.add.text(w / 2, 420, `평균 ${ending.gpa.toFixed(2)} / 4.5     점수 ${ending.score}`, { fontFamily: FONT, fontSize: '28px', color: '#ffffff' }).setOrigin(0.5);

    const button = (x: number, label: string, onClick: () => void) => {
      const t = this.add.text(x, 530, label, { fontFamily: FONT, fontSize: '28px', color: '#ffffff', backgroundColor: '#e8590c', padding: { x: 28, y: 14 } })
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerdown', onClick);
      return t;
    };
    button(w / 2 - 150, '다시 하기', () => this.scene.start('game'));
    const share = button(w / 2 + 150, '공유하기', async () => {
      const text = `제1공학관 부수기 · ${title} · 평균 ${ending.gpa.toFixed(2)} · 점수 ${ending.score}`;
      const url = location.href;
      try {
        if (navigator.share) await navigator.share({ title: '제1공학관 부수기', text, url });
        else { await navigator.clipboard.writeText(`${text} ${url}`); share.setText('복사됨'); }
      } catch {
        // User closed the share sheet, or clipboard was refused: nothing to undo.
      }
    });
  }
}
