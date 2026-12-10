import { newStick, STICK_RADIUS, stickDown, stickMove, stickUp } from '../rules/joystick';
import type { Controls } from './input';

export function createTouch(): { read: () => Controls; reset: () => void } {
  const root = document.createElement('div');
  root.id = 'touch';
  root.innerHTML = `
    <div id="stick-zone" aria-hidden="true"><div id="stick-base" hidden><div id="stick-knob"></div></div></div>
    <button type="button" id="swap">교체</button>
    <button type="button" id="attack">공격</button>`;
  document.body.append(root);
  const zone = root.querySelector<HTMLDivElement>('#stick-zone')!;
  const base = root.querySelector<HTMLDivElement>('#stick-base')!;
  const knob = root.querySelector<HTMLDivElement>('#stick-knob')!;
  const attack = root.querySelector<HTMLButtonElement>('#attack')!;
  const swap = root.querySelector<HTMLButtonElement>('#swap')!;

  let stick = newStick();
  const attackFingers = new Set<number>();
  // 한 프레임보다 짧게 톡 쳐도 놓치지 않게 눌렸다는 사실을 다음 read까지 남긴다
  let attackTapped = false;
  let swapPressed = false;

  const draw = () => {
    base.hidden = stick.pointerId === null;
    base.style.left = `${stick.origin.x}px`;
    base.style.top = `${stick.origin.y}px`;
    knob.style.transform = `translate(${stick.move.x * STICK_RADIUS}px, ${stick.move.y * STICK_RADIUS}px)`;
  };
  const point = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY });

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    stick = stickDown(stick, e.pointerId, point(e));
    draw();
  });
  zone.addEventListener('pointermove', (e) => {
    stick = stickMove(stick, e.pointerId, point(e));
    draw();
  });
  attack.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    attack.setPointerCapture(e.pointerId);
    attackFingers.add(e.pointerId);
    attackTapped = true;
  });
  swap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    swapPressed = true;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    zone.addEventListener(type, (e) => {
      stick = stickUp(stick, e.pointerId);
      draw();
    });
    attack.addEventListener(type, (e) => attackFingers.delete(e.pointerId));
  }

  // 전화가 오거나 앱을 바꾸면 pointerup이 안 올 수 있다
  const reset = () => {
    stick = newStick();
    attackFingers.clear();
    attackTapped = swapPressed = false;
    draw();
  };
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', reset);

  return {
    reset,
    read() {
      const controls = { move: stick.move, attack: attackTapped || attackFingers.size > 0, swap: swapPressed };
      attackTapped = swapPressed = false;
      return controls;
    },
  };
}
