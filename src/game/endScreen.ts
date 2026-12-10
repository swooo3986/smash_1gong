import { shareResult, shareText } from '../rules/share';

export function showEndScreen(outcome: 'escaped' | 'grad', score: number, level: number) {
  const text = shareText(outcome, score, level);
  const url = location.origin + location.pathname;
  const el = document.createElement('div');
  el.id = 'end';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'end-title');
  el.tabIndex = -1;
  el.innerHTML = `
    <h1 id="end-title">${outcome === 'escaped' ? '탈출 성공!' : '대학원 진학'}</h1>
    <p class="score">${score}점</p>
    <p>${text}</p>
    <div class="buttons"><button type="button" id="share">공유하기</button><button type="button" id="again">다시 하기</button></div>
    <p id="share-status" role="status"></p>`;
  document.body.append(el);
  // 버튼에 바로 포커스를 주면 누르고 있던 Space가 버튼을 눌러 버린다
  el.focus();

  const status = el.querySelector<HTMLParagraphElement>('#share-status')!;
  el.querySelector<HTMLButtonElement>('#again')!.onclick = () => location.reload();
  el.querySelector<HTMLButtonElement>('#share')!.onclick = async () => {
    const result = await shareResult(navigator, text, url);
    if (result === 'copied') status.textContent = '복사했어요';
    if (result === 'manual') {
      status.textContent = '아래 글을 길게 눌러 복사해 주세요';
      const box = el.querySelector('textarea') ?? el.appendChild(document.createElement('textarea'));
      box.readOnly = true;
      box.setAttribute('aria-label', '공유할 글');
      box.value = `${text} ${url}`;
      box.select();
    }
  };
}
