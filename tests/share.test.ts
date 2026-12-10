import { expect, it } from 'vitest';
import { shareResult, shareText } from '../src/rules/share';

const url = 'https://example.test/';

it('writes the ending text', () => {
  expect(shareText('escaped', 1110, 3)).toBe('🏃 1공 탈출 성공! 파괴 단계 3, 1110점. 너도 부수러 와.');
  expect(shareText('grad', 0, 3)).toBe('🎓 대학원 진학 엔딩. 축하합니다… 5년 뒤에 뵙겠습니다. (0점)');
});

it('uses the native share sheet', async () => {
  const sent: unknown[] = [];
  expect(await shareResult({ share: async (d) => { sent.push(d); } }, 'hi', url)).toBe('shared');
  expect(sent).toEqual([{ text: 'hi', url }]);
});

it('respects a cancelled share', async () => {
  let copied = false;
  const nav = {
    share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); },
    clipboard: { writeText: async () => { copied = true; } },
  };
  expect(await shareResult(nav, 'hi', url)).toBe('cancelled');
  expect(copied).toBe(false);
});

it('falls back to copying, then to manual selection', async () => {
  let text = '';
  const broken = async () => { throw new Error('blocked'); };
  expect(await shareResult({ share: broken, clipboard: { writeText: async (t) => { text = t; } } }, 'hi', url)).toBe('copied');
  expect(text).toBe(`hi ${url}`);
  expect(await shareResult({ clipboard: { writeText: broken } }, 'hi', url)).toBe('manual');
});
