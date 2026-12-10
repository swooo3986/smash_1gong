import type Phaser from 'phaser';
import type { Vec } from '../rules/map';

export interface Controls { move: Vec; attack: boolean; swap: boolean }

const USED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'KeyJ', 'KeyQ']);

export function createKeyboard(scene: Phaser.Scene): () => Controls {
  const held = new Set<string>();
  let swapPressed = false;
  // e.code(물리 키)로 읽어야 한글 입력 상태에서도 WASD와 Q가 먹힌다
  window.addEventListener('keydown', (e) => {
    if (!USED.has(e.code)) return;
    if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLTextAreaElement) return;
    e.preventDefault();
    if (e.code === 'KeyQ' && !e.repeat) swapPressed = true;
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  const any = (...codes: string[]) => codes.some((c) => held.has(c));
  return () => {
    const x = Number(any('KeyD', 'ArrowRight')) - Number(any('KeyA', 'ArrowLeft'));
    const y = Number(any('KeyS', 'ArrowDown')) - Number(any('KeyW', 'ArrowUp'));
    const len = Math.hypot(x, y) || 1;
    const p = scene.input.activePointer;
    // 터치는 클릭 공격에서 제외한다. 폰은 공격 버튼을 쓴다
    const clicking = p.isDown && !p.wasTouch && p.leftButtonDown();
    const swap = swapPressed;
    swapPressed = false;
    return { move: { x: x / len, y: y / len }, attack: any('Space', 'KeyJ') || clicking, swap };
  };
}
