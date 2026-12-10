import Phaser from 'phaser';
import { PlayScene } from './game/PlayScene';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#111318',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [PlayScene],
});

// 개발 서버에서만: 브라우저 콘솔과 확인 스크립트에서 상태를 들여다보기 위한 손잡이
if (import.meta.env.DEV) Object.assign(window, { game });
