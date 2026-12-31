import { copyPages, PAGES } from '../rules/chore';
import { MAX_CAPTURES } from '../rules/run';

export function showChoreScreen(captures: number, onDone: () => void) {
  const el = document.createElement('div');
  el.id = 'chore';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'chore-title');
  el.setAttribute('aria-describedby', 'chore-help');
  el.tabIndex = -1;
  el.innerHTML = `
    <h1 id="chore-title">학부연구생이 되었습니다</h1>
    <p>잡힘 ${captures}/${MAX_CAPTURES}</p>
    <p id="chore-help">잡일: 복사 ${PAGES}장! 스페이스나 화면을 연타하세요</p>
    <p class="score"></p>
    <progress max="${PAGES}" aria-label="복사한 장수"></progress>`;
  const count = el.querySelector<HTMLParagraphElement>('.score')!;
  const bar = el.querySelector<HTMLProgressElement>('progress')!;

  let pages = 0;
  const draw = () => {
    count.textContent = `${pages} / ${PAGES}`;
    bar.value = pages;
  };
  const press = () => {
    pages = copyPages(pages);
    draw();
    if (pages < PAGES) return;
    window.removeEventListener('keydown', onKey);
    el.remove();
    onDone();
  };
  // 누르고만 있으면 repeat가 계속 온다. 새로 누른 것만 센다
  const onKey = (e: KeyboardEvent) => {
    if (e.code !== 'Space') return;
    e.preventDefault();
    if (!e.repeat) press();
  };
  window.addEventListener('keydown', onKey);
  el.addEventListener('pointerdown', (e) => {
    // 뒤따르는 마우스 이벤트가 뒤의 게임에 닿으면 공격이 된다
    e.preventDefault();
    press();
  });

  draw();
  document.body.append(el);
  el.focus();
}
